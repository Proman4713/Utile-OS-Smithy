import { CommonData } from '../../utils/common';
import createRouteDefinition from '../../utils/createRouteDefinition';
import DBProvider from '../../utils/DBProvider';

export default createRouteDefinition(
	async (request, path, ghClientSecret, ghClientId, env) => {
		const routedSlug = request.headers.get('article-routed-slug');
		const rawUrl = `https://raw.githubusercontent.com/${env.DOCS_REPO}/refs/heads/main/docs/${routedSlug}.md`;
		console.log(rawUrl);
		const articleContent = await fetch(rawUrl);

		if (!articleContent.ok)
			return new Response(articleContent.statusText, { headers: CommonData.CORS_HEADERS, status: articleContent.status });

		const mdContents = await articleContent.text();

		const isRoot = !routedSlug.includes('/');
		const [sectionName, articleSlug] = routedSlug.split('/');

		const articleData = await DBProvider.DB
			.prepare('SELECT title FROM cached_docs_articles WHERE slug = ? AND cached_docs_section_name = ?')
			.bind(isRoot ? routedSlug : articleSlug, isRoot ? 'root' : sectionName)
			.first();
		
		if (!articleData) {
			return new Response('Not found', { headers: CommonData.CORS_HEADERS, status: 404 });
		}
		
		const response = {
			title: articleData?.title || null,
			content: mdContents
		};
		
		return new Response(JSON.stringify(response), {
			headers: CommonData.CORS_HEADERS
		});
	},
	'GET'
);