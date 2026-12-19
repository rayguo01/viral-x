import assert from 'node:assert/strict';
import test from 'node:test';
import { Response } from 'node-fetch';
import { TwitterApiClient } from './twitter-api-client';

test('领域搜索使用新密钥，缺少游标时不会重复请求第一页', async () => {
  let calls = 0;
  const client = TwitterApiClient.fromEnv({ BLIPBIRD_API_KEY: 'new', TWITTER_API_IO_KEY: 'old' }, async (url, init) => {
    calls++;
    assert.equal(new URL(String(url)).origin, 'https://api.blipbird.com');
    assert.equal(new URL(String(url)).searchParams.get('queryType'), 'Top');
    assert.deepEqual(init?.headers, { 'X-API-Key': 'new' });
    assert.equal(init?.redirect, 'error');
    return new Response(JSON.stringify({ tweets: [{ id: '1', text: 'abc' }], has_next_page: true }));
  });
  assert.equal((await client.search('AI', 2)).length, 1);
  assert.equal(calls, 1);
});

test('旧密钥仍然绑定原域名，410 给出明确提示', async () => {
  const client = TwitterApiClient.fromEnv({ TWITTER_API_IO_KEY: 'old' }, async (url) => {
    assert.equal(new URL(String(url)).origin, 'https://api.twitterapi.io');
    return new Response(undefined, { status: 410 });
  });
  await assert.rejects(client.search('AI'), /410/);
});

test('KOL 动态兼容嵌套列表并遵守数量限制', async () => {
  const client = TwitterApiClient.fromEnv({ BLIPBIRD_API_KEY: 'new' }, async () =>
    new Response(JSON.stringify({ data: { tweets: [{ id: '1' }, { id: '2' }] } }))
  );
  assert.equal((await client.getUserTweets('ada', 1)).length, 1);
});
