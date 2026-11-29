import { Accordion, Button, SideNavigation } from '@canonical/react-components';
import { useMemo, useState } from 'react';
import { data, useLoaderData, useNavigate } from 'react-router';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeHighlight from 'rehype-highlight';
import remarkAlert from 'remark-github-blockquote-alert';
import rehypeSlug from 'rehype-slug';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';

import styles from "../../styles/Docs.module.css";
import 'github-markdown-css/github-markdown.css';
import 'remark-github-blockquote-alert/alert.css'
import 'highlight.js/styles/github-dark.css';
import loadDocumentationTree from '../../utils/loadDocumentationTree';
import { cloudflareContext } from '../../context';

function ArticleLink({routedSlug, title, currentTitle}) {
	const navigate = useNavigate();

	return <Button
				dense
				appearance='link'
				className={styles.articleLink}
				style={{ fontWeight: title === currentTitle ? 'bold' : 'normal' }}
				onClick={() => navigate(`/docs/${routedSlug}`)}
			>
				{title}
			</Button>
}

/**
 * @type {import('react-router').LoaderFunction}
 * @param {import('react-router').LoaderFunctionArgs} param0
 */
export async function loader({ params, context }) {
	const routedSlug = params['*'];
	if (routedSlug.endsWith('index')) throw data('Not found', { status: 404 });

	const DOCS_REPO = import.meta.env.VITE_APP_DOCS_REPO;
	const rawUrl = `https://raw.githubusercontent.com/${DOCS_REPO}/refs/heads/main/docs/${routedSlug}.md`;
	console.log(rawUrl);
	const articleContent = await fetch(rawUrl);

	if (!articleContent.ok)
		throw data(articleContent.statusText, { status: articleContent.status })

	const mdContents = await articleContent.text();

	let docTree;
	try {
		docTree = await loadDocumentationTree(context.get(cloudflareContext).env.UTILE_OS_REPO_TOKEN);
	} catch (err) {
		throw data(err);
	}

	const isRoot = !routedSlug.includes('/');
	const [sectionName] = routedSlug.split('/');

	return {
		article: mdContents,
		articleTitle: isRoot
			? docTree['root'][routedSlug]
			: docTree[sectionName][routedSlug],
		articleSection: isRoot ? 'root' : sectionName,
		docTree
	};
}

/**
 * @type {import('react-router').MetaFunction}
 */
export const meta = ({ loaderData }) => [
	{ title: `${loaderData.articleTitle} | Utile OS Docs` }
];

export default function Docs() {
	const data = useLoaderData();
	const [expandedSection, setExpandedSection] = useState(data.articleSection);

	const markdown = useMemo(() => {
		return <Markdown
			remarkPlugins={[
				remarkGfm,
				remarkAlert
			]}
			rehypePlugins={[
				rehypeRaw,
				rehypeHighlight,
				rehypeSlug,
				[
					rehypeAutolinkHeadings,
					{
						properties: {
							className: [styles.headerAnchor],
							ariaLabel: 'Link to this section',
						},
						content: {
							type: 'element',
							tagName: 'i',
							properties: { className: ['p-icon--get-link'], ariaHidden: 'true' },
							children: [],
						},
					}
				]
			]}
		>{data.article}</Markdown>
	}, [data.article]);

	const accordionSections = useMemo(() => {
		return Object.entries(data.docTree)
			.filter(([sectionName]) => sectionName !== 'root')
			.map(([sectionName, articles]) => ({
				title: sectionName,
				key: sectionName,
				content: Object.entries(articles).map(([routedSlug, title], i) => (
					<ArticleLink key={i} routedSlug={routedSlug} title={title} currentTitle={data.articleTitle} />
				))
			}))
	}, [data.docTree])

	return (
		<>
			<meta property='og:title' content={data.articleTitle} />
			<meta property='twitter:title' content={data.articleTitle} />
			<meta property='og:description' content='Utile OS Developer Documentation.' />
			<meta name='description' content='Utile OS Developer Documentation.' />

			<div className='l-docs'>
				<SideNavigation className={`l-docs__sidebar ${styles.sidebar}`}>
					{Object.entries(data.docTree['root']).map(([routedSlug, title], i) => (
						<ArticleLink key={i} routedSlug={routedSlug} title={title} currentTitle={data.articleTitle} />
					))}
					<Accordion
						sections={accordionSections}
						externallyControlled
						expanded={expandedSection}
						onExpandedChange={setExpandedSection}
					/>
				</SideNavigation>
				<div className='l-docs__title' id='main-content'>
					<div className='p-strip is-shallow u-no-padding--bottom'>
						<div className='u-fixed-width'>
							<h1>{data.articleTitle}</h1>
							<hr />
						</div>
					</div>
				</div>
				<div className='l-docs__main'>
					<div className='p-section'>
						<main className='u-fixed-width'>{markdown}</main>
					</div>
				</div>
			</div>
		</>
	);
}