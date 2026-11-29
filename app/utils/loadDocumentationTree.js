import matter from 'gray-matter';

/**
 * 
 * @param {string} accessToken GitHub PAT
 * @returns {Promise< { [sectionName: string]: { [routedSlug: string]: [title: string] } } & { root?: { [routedSlug: string]: [title: string] } } >}
 */
export default async function loadDocumentationTree(accessToken) {
	const DOCS_REPO = import.meta.env.VITE_APP_DOCS_REPO;

	const res = await fetch(`https://api.github.com/repos/${DOCS_REPO}/git/trees/main:docs?recursive=1`, {
		headers: {
			Accept: 'application/vnd.github.v3+json',
			'User-Agent': 'Proman4713',
			Authorization: `Bearer ${accessToken}`
		}
	});
	if (!res.ok) {
		console.log(res);
		throw new Error(await res.text());
	}
	const docTree = await res.json();

	const sectionIndexes = docTree['tree'].filter(
		i => i.path.endsWith('index.md')
	);
	let sections = {};
	
	for (const sectionIndex of sectionIndexes) {
		//! We only allow one level
		// TODO: Document this fact as part of the documentation
		const [sectionName] = sectionIndex['path'].split('/');
		const rawUrl = `https://raw.githubusercontent.com/${DOCS_REPO}/refs/heads/main/docs/${sectionIndex['path']}`;
		const indexContent = await fetch(rawUrl);
		const mdContents = await indexContent.text();

		const { data: metadata } = matter(mdContents);

		sections['root'] = {};
		// 'entry' is the article's .md filename
		for (const entry in metadata) {
			const isRoot = sectionName === 'index.md';
			const slug = entry.replace(/\.md$/, '');
			const routedSlug = isRoot ? slug : `${sectionName}/${slug}`;
			const title = metadata[entry];

			if (isRoot)
				sections['root'][routedSlug] = title;
			else
				(sections[sectionName] ??= {})[routedSlug] = title;
		}
	}

	return sections;
}