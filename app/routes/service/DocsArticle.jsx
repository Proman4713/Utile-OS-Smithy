import React, { useEffect, useMemo } from 'react';
import { data, Link, useLoaderData } from 'react-router';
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

/**
 * 
 * @param {React.AnchorHTMLAttributes<HTMLAnchorElement>} param0 
 * @returns {React.JSX.Element}
 */
function MarkdownLink({ href = '', children, ...props }) {
	// Check for external URLs, protocol links (mailto:, tel:), or same-page hash anchors
	const isExternal = /^(https?:\/\/|mailto:|tel:|#)/i.test(href);

	if (isExternal) {
		return (
			<a href={href} target="_blank" rel="noopener noreferrer" {...props}>
				{children}
			</a>
		);
	}

	// Internal link (e.g., "./guide", "../intro", "/docs")
	return (
		<Link to={href.replace(/\.md$/, '')} {...props}>
			{children}
		</Link>
	);
}

/**
 * @type {import('react-router').LoaderFunction}
 * @param {import('react-router').LoaderFunctionArgs} param0
 */
export async function loader({ request, params }) {
	const routedSlug = params['*'];
	if (routedSlug.endsWith('/index') || routedSlug === 'index') throw data('Not found', { status: 404 });

	const reqUrl = new URL(request.url);
	const rootURL = reqUrl.origin;

	const articleResponse = await fetch(`${rootURL}/api/docs/get-article`, {
		headers: {
			'article-routed-slug': routedSlug
		}
	});
	if (!articleResponse.ok) {
		console.log(articleResponse);
		throw data(articleResponse.statusText, { status: articleResponse.status });
	}
	const articleData = await articleResponse.json();

	return articleData;
}

/**
 * @type {import('react-router').MetaFunction}
 */
export const meta = ({ loaderData }) => [
	{ title: `${loaderData.title} | Utile OS Docs` }
];

export default function Docs() {
	const data = useLoaderData();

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
			components={{ a: MarkdownLink }}
		>{data.content}</Markdown>
	}, [data.content]);

	useEffect(() => {
		console.log(data);
	}, [data]);

	return (
		<>
			<meta property='og:title' content={data.title} />
			<meta property='twitter:title' content={data.title} />
			<meta property='og:description' content='Utile OS Developer Documentation.' />
			<meta name='description' content='Utile OS Developer Documentation.' />

			{markdown}
		</>
	);
}