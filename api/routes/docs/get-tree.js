import { CommonData } from '../../utils/common';
import createRouteDefinition from '../../utils/createRouteDefinition';
import DBProvider, { DBDocsSection } from '../../utils/DBProvider';

export default createRouteDefinition(
	async () => {
		let docSections = [];
		
		/**
		 * @type {{results: DBDocsSection[]}}
		 */
		const { results: databaseDocSections} = await DBProvider.DB
			.prepare('SELECT * FROM cached_docs_sections ORDER BY name COLLATE NOCASE ASC')
			.all();
		
		for (const section of databaseDocSections) {
			/**
			 * @type {{results: DBDocsSection['articles']}}
			 */
			const { results: databaseDocArticles } = await DBProvider.DB
				.prepare('SELECT slug, title FROM cached_docs_articles WHERE cached_docs_section_name = ? ORDER BY slug COLLATE NOCASE ASC')
				.bind(section.name)
				.all();
			
			docSections.push({
				name: section.name,
				slug: section.slug,
				articles: databaseDocArticles
			});
		}

		return new Response(JSON.stringify(docSections), {
			headers: CommonData.CORS_HEADERS
		});
	},
	'GET'
);