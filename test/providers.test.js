import assert from 'node:assert/strict';
import test from 'node:test';
import { MockImageModelV4, MockLanguageModelV4 } from 'ai/test';
import { generateImageFromProvider, initializeProvider, promptModel } from '../dist/providers.js';

test('prompt forwards instructions, user text and token limit to the v4 model', async () => {
  const model = new MockLanguageModelV4({
    doGenerate: async ({ prompt, maxOutputTokens }) => {
      assert.equal(maxOutputTokens, 12);
      assert.equal(prompt[0].role, 'system');
      assert.equal(prompt[0].content, 'Be brief');
      assert.equal(prompt[1].role, 'user');
      assert.equal(prompt[1].content[0].text, 'Hello');
      return {
        content: [{ type: 'text', text: 'Hi' }],
        finishReason: { unified: 'stop', raw: 'stop' },
        usage: { inputTokens: { total: 3 }, outputTokens: { total: 1 } },
        warnings: [],
      };
    },
  });
  const result = await promptModel({ getModel: () => model }, 'mock', 'Hello', {
    systemPrompt: 'Be brief', maxTokens: 12,
  });
  assert.equal(result, 'Hi');
});

test('image generation returns base64 and MIME type from a v4 model', async () => {
  const base64 = 'iVBORw0KGgo=';
  const model = new MockImageModelV4({
    doGenerate: async ({ prompt }) => {
      assert.equal(prompt, 'A lake');
      return {
        images: [base64],
        warnings: [],
        response: { timestamp: new Date(), modelId: 'mock', headers: {} },
      };
    },
  });
  const images = await generateImageFromProvider({ getImageModel: () => model }, 'mock', 'A lake');
  assert.deepEqual(images, [{ base64, mimeType: 'image/png' }]);
});

test('default Google image models are Gemini v4 models', () => {
  const google = initializeProvider({ id: 'google', provider: 'google', apiKey: 'test' });
  const images = google.modelDetails.filter(model => model.capability === 'image');
  assert.ok(images.length);
  for (const { id } of images) {
    assert.match(id, /^gemini-/);
    assert.equal(google.getImageModel(id).specificationVersion, 'v4');
  }
});
