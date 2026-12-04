import { Accordion, Button, SideNavigation } from '@canonical/react-components';
import { useEffect, useMemo, useState } from 'react';
import { data, Outlet, useLoaderData, useNavigate, useParams } from 'react-router';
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

function ArticleLink({sectionName, title, currentSlug, slug}) {
	const navigate = useNavigate();
	const sectionLink = sectionName === 'root' ? '/docs' : `/docs/${sectionName}`;

	return <Button
				dense
				appearance='link'
				className={styles.articleLink}
				style={{ fontWeight: slug === currentSlug ? 'bold' : 'normal' }}
				onClick={() => navigate(`${sectionLink}/${slug}`)}
			>
				{title}
			</Button>
}

/**
 * @type {import('react-router').LoaderFunction}
 * @param {import('react-router').LoaderFunctionArgs} param0
 */
export async function loader({ request }) {
	const reqUrl = new URL(request.url);
	const rootURL = reqUrl.origin;

	const docSectionsRes = await fetch(`${rootURL}/api/docs/get-tree`);
	if (!docSectionsRes.ok) {
		console.log(docSectionsRes);
		throw data(docSectionsRes.statusText, docSectionsRes.status);
	}
	const docSections = await docSectionsRes.json();

	return docSections;
}

export function shouldRevalidate() {
	return false;
}

/**
 * @type {import('react-router').MetaFunction}
 */
export const meta = ({ loaderData }) => [
	{ title: `${loaderData.articleTitle} | Utile OS Docs` }
];

export default function Docs() {
	const data = useLoaderData();
	const params = useParams();

	const {currentSectionName, currentSlug} = useMemo(() => {
		const routedSlug = params['*'];
		const isRoot = !routedSlug.includes('/');
		const [sectionSlug, articleSlug] = routedSlug.split('/');

		return {
			currentSectionName: isRoot ? 'root' : sectionSlug,
			currentSlug: isRoot ? routedSlug : articleSlug
		};
	}, [params])

	const [expandedSection, setExpandedSection] = useState(currentSectionName);

	useEffect(() => {
		console.log(data);
	}, [data]);

	const accordionSections = useMemo(() => {
		return data
			.filter(section => section.name !== 'root')
			.map(section => ({
				title: section.name,
				key: section.name,
				content: section.articles.map((article, i) => (
					<ArticleLink key={i} sectionName={section.name} title={article.title} slug={article.slug} currentSlug={currentSlug} />
				))
			}))
	}, [currentSlug, data]);

	return (
		<>
			<div className='l-docs'>
				<SideNavigation className={`l-docs__sidebar ${styles.sidebar}`}>
					{data.filter(section => section.name === 'root')?.[0].articles.map((article, i) => (
						<ArticleLink key={i} sectionName={'root'} title={article.title} slug={article.slug} currentSlug={currentSlug} />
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
							{/* Let's use the information we have instead of fetching everything */}
							<h1>{data.filter(section => section.name === currentSectionName)[0].articles.filter(article => article.slug === currentSlug)[0].title}</h1>
							<hr />
						</div>
					</div>
				</div>
				<div className='l-docs__main'>
					<div className='p-section'>
						<main className='u-fixed-width'>
							<Outlet />
						</main>
					</div>
				</div>
			</div>
		</>
	);
}