import { Col, Input, List, Row } from '@canonical/react-components';
import matter from 'gray-matter';
import { useMemo } from 'react';
import { data, Link, useLoaderData } from 'react-router';
import loadDocumentationTree from '../../utils/loadDocumentationTree';
import { cloudflareContext } from '../../context';

function DocsCell({ title, sectionName, articles }) {
	const sectionLink = sectionName === 'root' ? '/docs' : `/docs/${sectionName}`;

	return (
		<>
			<span>{title}</span>
			<ul style={{ listStyleType: 'disc' }}>
				{articles.map((article, index) => (
					<li key={index}><Link to={`${sectionLink}/${article.slug}`}>{article.title}</Link></li>
				))}
			</ul>
		</>
	);
}

/**
 * @type {import('react-router').MetaFunction}
 */
export const meta = () => [
	{ title: 'Utile OS Docs | Smithy' }
];

/**
 * @type {import('react-router').LoaderFunction}
 * @param {import('react-router').LoaderFunctionArgs} param0
 */
export async function loader({ request }) {
	const rootURL = new URL(request.url).origin;
	const res = await fetch(`${rootURL}/api/docs/get-tree`);

	if (!res.ok) {
		console.log(res);
		throw data(res.statusText, res.status);
	}
	const docSections = await res.json();

	return docSections;
}

export default function DocsHome() {
	const sections = useLoaderData();

	const listItems = useMemo(() => {		
		return sections.map((section, idx) =>
			<DocsCell key={idx} title={section.name === 'root' ? 'Overview' : section.name} sectionName={section.name} articles={section.articles} />
		)
	}, [sections])

	return (
		<>
			<meta property='og:title' content='Utile OS Docs' />
			<meta property='twitter:title' content='Utile OS Docs' />
			<meta property='og:description' content='Utile OS Developer Documentation.' />
			<meta name='description' content='Utile OS Developer Documentation.' />

			<div className='p-section--hero'>
				<div className='row--25-75'>
					<div className='col'>
						<div className='p-section--shallow'>
							<h1>Utile OS Developer Documentation</h1>
							<h2>Learn the concepts required to contribute to the various components of Utile OS.</h2>
						</div>
						<Input type='text' placeholder='Search documentation (unimplemented)...' />
					</div>
				</div>
			</div>
			<div className='p-section'>
				<Row>
					<hr />
					<Col>
						<h2>All Documentation</h2>
						<List
							split
							divided
							items={listItems}
						/>
					</Col>
				</Row>
			</div>
		</>
	);
}