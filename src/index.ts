import { html } from './ui';
import { drizzle } from 'drizzle-orm/d1';
import { eq, asc, and } from 'drizzle-orm';
import * as schema from './db/schema';
import { hashPassword, signJwt, verifyJwt } from './auth';
import { Agent, routeAgentRequest } from 'agents';
import { withVoice, WorkersAIFluxSTT, WorkersAITTS } from '@cloudflare/voice';

type ChatMode = 'cloudflare' | 'personal';

const DEFAULT_CHAT_MODE: ChatMode = 'cloudflare';
const CLOUDFLARE_MODEL = '@cf/meta/llama-3-8b-instruct';
const TTS_MODEL = '@cf/deepgram/aura-2-en';

const VoiceAgentBase = withVoice(Agent as any);

export class CloudflareVoiceAgent extends VoiceAgentBase {
	transcriber = new WorkersAIFluxSTT((this as any).env.AI);
	tts = new WorkersAITTS((this as any).env.AI);

	async onTurn(transcript: string): Promise<string> {
		const aiResponse = await (this as any).env.AI.run(CLOUDFLARE_MODEL, {
			messages: [
				{
					role: 'system',
					content:
						'You are a Cloudflare-only assistant. Answer questions only about Cloudflare products, docs, APIs, limits, and usage. Refuse non-Cloudflare questions.',
				},
				{
					role: 'user',
					content: transcript,
				},
			],
		});

		const responseText = (aiResponse as any)?.response;
		return responseText || 'I can only answer Cloudflare-related questions.';
	}
}

function getChatMode(value: unknown): ChatMode {
	return value === 'personal' ? 'personal' : DEFAULT_CHAT_MODE;
}

function getModeHistory(db: any, userId: string, mode: ChatMode) {
	return db.query.messages.findMany({
		where: and(eq(schema.messages.userId, userId), eq(schema.messages.mode, mode)),
		orderBy: [asc(schema.messages.createdAt)],
	});
}

function summarizeSvgChart(svgText: string): string {
	const extractedText = Array.from(svgText.matchAll(/<text[^>]*>([^<]+)<\/text>/gi))
		.map((match) => match[1]?.trim())
		.filter(Boolean)
		.slice(0, 8);

	if (extractedText.length > 0) {
		return `Chart overview. The chart contains these labels: ${extractedText.join(', ')}.`;
	}

	return 'Chart overview. This chart was generated in the application. No readable labels were detected in the SVG text.';
}

function resolveSpeaker(input: unknown): 'janus' | 'asteria' {
	if (input === 'male' || input === 'angus' || input === 'janus') return 'janus';
	return 'asteria';
}

function normalizeSpeechText(input: string): string {
	let text = input || '';
	text = text.replace(/```[\s\S]*?```/g, ' ');
	text = text.replace(/`([^`]+)`/g, '$1');
	text = text.replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1');
	text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1');
	text = text.replace(/https?:\/\/\S+/g, ' link ');
	text = text.replace(/[#>*_~]/g, ' ');
	text = text.replace(/\s+/g, ' ').trim();
	return applySpeechPronunciationFixes(text).slice(0, 4000);
}

function applySpeechPronunciationFixes(input: string): string {
	let text = input;

	// Common Cloudflare/domain acronyms that sound unclear when read as words.
	const acronymMap: Record<string, string> = {
		API: 'A P I',
		CDN: 'C D N',
		DNS: 'D N S',
		DDoS: 'D D O S',
		SSL: 'S S L',
		TLS: 'T L S',
		HTTP: 'H T T P',
		HTTPS: 'H T T P S',
		JWT: 'J W T',
		KV: 'K V',
		D1: 'D one',
		R2: 'R two',
		AI: 'A I',
		SDK: 'S D K',
		SQL: 'S Q L',
		CLI: 'C L I',
	};

	for (const [from, to] of Object.entries(acronymMap)) {
		const regex = new RegExp(`\\b${from}\\b`, 'g');
		text = text.replace(regex, to);
	}

	// Standalone single letter "S" should be pronounced "ess".
	text = text.replace(/\bS\b/g, 'ess');

	return text;
}

export default {
	async fetch(request, env, ctx): Promise<Response> {
		const url = new URL(request.url);
		const runtimeEnv = env as Env & {
			JWT_SECRET?: string;
			AI_SEARCH_CHAT_URL?: string;
			AI_SEARCH_API_TOKEN?: string;
		};
		const JWT_SECRET = runtimeEnv.JWT_SECRET || 'dev_secret_key';

		const agentResponse = await routeAgentRequest(request, env, {
			onBeforeConnect: async (agentRequest: Request) => {
				const token = new URL(agentRequest.url).searchParams.get('token');
				if (!token) {
					return new Response('Unauthorized', { status: 401 });
				}

				const userId = await verifyJwt(token, JWT_SECRET);
				if (!userId) {
					return new Response('Unauthorized', { status: 401 });
				}
			},
		});

		if (agentResponse) {
			return agentResponse;
		}

		// 1. Serve UI
		if (request.method === 'GET' && url.pathname === '/') {
			return new Response(html, {
				headers: { 'content-type': 'text/html;charset=UTF-8' },
			});
		}

		const db = drizzle(env.DB, { schema });

		// 2. Auth: Sign up
		if (request.method === 'POST' && url.pathname === '/api/auth/signup') {
			try {
				const { email, password } = await request.json() as any;
				if (!email || !password) return new Response('Missing fields', { status: 400 });

				const hashedPassword = await hashPassword(password);
				const userId = crypto.randomUUID();

				await db.insert(schema.users).values({
					id: userId,
					email,
					passwordHash: hashedPassword,
					createdAt: new Date(),
				});

				const token = await signJwt(userId, JWT_SECRET);
				return Response.json({ token, userId });
			} catch (e: any) {
				console.error("Signup error:", e.message || e);
				return new Response('Email already exists or invalid payload', { status: 400 });
			}
		}

		// 3. Auth: Login
		if (request.method === 'POST' && url.pathname === '/api/auth/login') {
			try {
				const { email, password } = await request.json() as any;

				const user = await db.query.users.findFirst({
					where: eq(schema.users.email, email)
				});

				if (!user) return new Response('Invalid credentials', { status: 401 });

				const hashedPassword = await hashPassword(password);
				if (user.passwordHash !== hashedPassword) {
					return new Response('Invalid credentials', { status: 401 });
				}

				const token = await signJwt(user.id, JWT_SECRET);
				return Response.json({ token, userId: user.id });
			} catch (e: any) {
				console.error("Login Error:", e.message || e);
				return new Response('Invalid payload', { status: 400 });
			}
		}

		// --- PROTECTED ROUTES BELOW ---
		const authHeader = request.headers.get('Authorization');
		if (!authHeader || !authHeader.startsWith('Bearer ')) {
			return new Response('Unauthorized', { status: 401 });
		}
		const token = authHeader.split(' ')[1];
		const userId = await verifyJwt(token, JWT_SECRET);

		if (!userId) {
			return new Response('Invalid or expired token', { status: 401 });
		}

		// 4. Get Chat History
		if (request.method === 'GET' && url.pathname === '/api/history') {
			const mode = getChatMode(url.searchParams.get('mode'));
			const history = await getModeHistory(db, userId, mode);
			return Response.json({ messages: history });
		}

		// 5. Chat Endpoint (AI execution and saving state)
		if (request.method === 'POST' && url.pathname === '/api/chat') {
			try {
				const body = await request.json() as any;
				const text = body.question;
				const mode = getChatMode(body.mode);

				if (!text) {
					return new Response('Missing question', { status: 400 });
				}

				// Generate Chart Logic (Mock implementation demonstrating R2)
				let chartUrl = null;
				if (
					mode === 'cloudflare' &&
					(text.toLowerCase().includes('generate a chart') || text.toLowerCase().includes('draw a chart'))
				) {
					// In a real app, AI generates SVG or you trigger a chart module. 
					// Here we generate an SVG placeholder and save it to R2.
					const svgContent = `<svg width="200" height="100" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#238636"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="white">Generated Chart</text></svg>`;
					const chartId = `chart_${crypto.randomUUID()}.svg`;

					// Save to R2
					await env.CHARTS_BUCKET.put(chartId, svgContent, {
						httpMetadata: { contentType: 'image/svg+xml' }
					});

					chartUrl = `/api/charts/${chartId}`;

					// Save to D1 Charts table
					await db.insert(schema.charts).values({
						id: crypto.randomUUID(),
						userId: userId,
						r2Url: chartUrl,
						createdAt: new Date(),
					});
				}

				// Save User Message to D1
				await db.insert(schema.messages).values({
					id: crypto.randomUUID(),
					userId,
					mode,
					role: 'user',
					content: text,
					createdAt: new Date(),
				});

				// Fetch history for AI context
				const history = await getModeHistory(db, userId, mode);

				let finalBotContent = '';

				if (mode === 'personal') {
					if (!runtimeEnv.AI_SEARCH_CHAT_URL || !runtimeEnv.AI_SEARCH_API_TOKEN) {
						return new Response('Missing AI Search endpoint configuration', { status: 500 });
					}

					const personalResponse = await fetch(runtimeEnv.AI_SEARCH_CHAT_URL, {
						method: 'POST',
						headers: {
							'content-type': 'application/json',
							authorization: `Bearer ${runtimeEnv.AI_SEARCH_API_TOKEN}`,
						},
						body: JSON.stringify({
							messages: [
								{
									role: 'system',
									content:
										'Answer only from the personal knowledge base. If the answer is not present in the indexed content, reply exactly: I do not have that information in the personal knowledge base.',
								},
								...history.map((m: typeof history[number]) => ({
									role: m.role === 'assistant' ? 'assistant' : 'user',
									content: m.content,
								})),
							],
						}),
					});

					if (!personalResponse.ok) {
						const errorText = await personalResponse.text();
						return new Response(`AI Search request failed: ${errorText}`, { status: 502 });
					}

					const personalData = (await personalResponse.json()) as any;
					finalBotContent =
						personalData?.choices?.[0]?.message?.content ||
						'I do not have that information in the personal knowledge base.';
				} else {
					const aiMessages = [
						{
							role: 'system',
							content:
								"You are a Cloudflare-only assistant. Answer questions only about Cloudflare products, docs, APIs, limits, and usage. If the user asks for a chart, mention that you've generated it. Refuse non-Cloudflare questions.",
						},
						...history.map((m: typeof history[number]) => ({ role: m.role, content: m.content })),
					];

					const aiResponse = await env.AI.run(CLOUDFLARE_MODEL, {
						messages: aiMessages,
					});

					finalBotContent = (aiResponse as any).response;
				}

				// Inject Chart URL into the bot's response if generated
				if (chartUrl) {
					finalBotContent += `\n\n![Generated Chart](${chartUrl})`;
				}

				// Save Bot Message to D1
				await db.insert(schema.messages).values({
					id: crypto.randomUUID(),
					userId,
					mode,
					role: 'assistant',
					content: finalBotContent,
					createdAt: new Date(),
				});

				return Response.json({ response: finalBotContent });
			} catch (e: any) {
				return new Response('Error processing chat: ' + e.message, { status: 500 });
			}
		}

		// 6. Serve Generated Charts from R2
		if (request.method === 'POST' && url.pathname === '/api/tts') {
			const body = (await request.json()) as { text?: string; speaker?: string };
			const text = (body?.text || '').trim();
			if (!text) {
				return new Response('Missing text', { status: 400 });
			}
			const speaker = resolveSpeaker(body?.speaker);
			const cleanedText = normalizeSpeechText(text);

			const ttsResponse = await env.AI.run(
				TTS_MODEL,
				{
					text: cleanedText,
					speaker,
				},
				{ returnRawResponse: true },
			);

			return ttsResponse as Response;
		}

		if (request.method === 'GET' && url.pathname.startsWith('/api/charts/') && url.pathname.endsWith('/voice')) {
			const objectName = url.pathname.replace('/api/charts/', '').replace('/voice', '');
			const chartUrl = `/api/charts/${objectName}`;
			const chartRecord = await db.query.charts.findFirst({
				where: and(eq(schema.charts.userId, userId), eq(schema.charts.r2Url, chartUrl)),
			});

			if (!chartRecord) {
				return new Response('Chart Not Found', { status: 404 });
			}

			const object = await env.CHARTS_BUCKET.get(objectName);
			if (!object) {
				return new Response('Chart Not Found', { status: 404 });
			}

			let summaryText =
				'Chart overview. The chart is available, but detailed labels could not be extracted automatically.';
			const speaker = resolveSpeaker(url.searchParams.get('speaker'));
			const contentType = object.httpMetadata?.contentType || '';

			if (contentType.includes('svg')) {
				const svgText = await object.text();
				summaryText = summarizeSvgChart(svgText);
			}

			const ttsResponse = await env.AI.run(
				TTS_MODEL,
				{
					text: normalizeSpeechText(summaryText),
					speaker,
				},
				{ returnRawResponse: true },
			);

			return ttsResponse as Response;
		}

		if (request.method === 'GET' && url.pathname.startsWith('/api/charts/')) {
			const objectName = url.pathname.replace('/api/charts/', '');
			const object = await env.CHARTS_BUCKET.get(objectName);

			if (object === null) {
				return new Response('Chart Not Found', { status: 404 });
			}

			const headers = new Headers();
			object.writeHttpMetadata(headers);
			headers.set('etag', object.httpEtag);

			return new Response(object.body, { headers });
		}

		return new Response('Not found', { status: 404 });
	},
} satisfies ExportedHandler<Env>;
