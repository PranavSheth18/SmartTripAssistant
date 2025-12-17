'use client';
import React from 'react';

interface MarkdownRendererProps {
    content: string;
    className?: string;
}

/**
 * A lightweight markdown renderer that supports:
 * - Headings (# ## ###)
 * - Bold (**text** or __text__)
 * - Italic (*text* or _text_)
 * - Inline code (`code`)
 * - Code blocks (```code```)
 * - Links ([text](url))
 * - Unordered lists (- or * or +)
 * - Ordered lists (1. 2. 3.)
 * - Blockquotes (>)
 * - Horizontal rules (---)
 */
export default function MarkdownRenderer({ content, className = '' }: MarkdownRendererProps) {
    const parseMarkdown = (text: string): React.ReactElement[] => {
        const lines = text.split('\n');
        const elements: React.ReactElement[] = [];
        let i = 0;
        let inCodeBlock = false;
        let codeBlockContent: string[] = [];
        let codeBlockLanguage = '';
        let listItems: string[] = [];
        let listType: 'ul' | 'ol' | null = null;

        const flushList = () => {
            if (listItems.length > 0 && listType) {
                const ListTag = listType;
                elements.push(
                    <ListTag key={`list-${i}`} className="ml-4 my-2 space-y-1">
                        {listItems.map((item, idx) => (
                            <li key={idx} className="list-item mb-3">
                                {parseInline(item)}
                            </li>
                        ))}
                    </ListTag>
                );
                listItems = [];
                listType = null;
            }
        };

        while (i < lines.length) {
            let line = lines[i];

            // Code block handling
            if (line.trim().startsWith('```')) {
                if (!inCodeBlock) {
                    flushList();
                    inCodeBlock = true;
                    codeBlockLanguage = line.trim().substring(3).trim();
                    codeBlockContent = [];
                } else {
                    inCodeBlock = false;
                    elements.push(
                        <pre key={`code-${i}`} className="bg-base-200 rounded-lg p-4 my-3 overflow-x-auto">
                            <code className="text-sm">
                                {codeBlockContent.join('\n')}
                            </code>
                        </pre>
                    );
                    codeBlockContent = [];
                }
                i++;
                continue;
            }

            if (inCodeBlock) {
                codeBlockContent.push(line);
                i++;
                continue;
            }

            // Empty line
            if (!line.trim()) {
                flushList();
                i++;
                continue;
            }

            // Headings
            const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
            if (headingMatch) {
                flushList();
                const level = headingMatch[1].length;
                const text = headingMatch[2];
                const sizeClasses = {
                    1: 'text-2xl font-bold mt-4 mb-2',
                    2: 'text-xl font-bold mt-3 mb-2',
                    3: 'text-lg font-semibold mt-3 mb-1',
                    4: 'text-base font-semibold mt-2 mb-1',
                    5: 'text-sm font-semibold mt-2 mb-1',
                    6: 'text-sm font-semibold mt-2 mb-1'
                };
                const className = sizeClasses[level as keyof typeof sizeClasses];
                const heading = level === 1 ? <h1 key={`heading-${i}`} className={className}>{parseInline(text)}</h1>
                    : level === 2 ? <h2 key={`heading-${i}`} className={className}>{parseInline(text)}</h2>
                    : level === 3 ? <h3 key={`heading-${i}`} className={className}>{parseInline(text)}</h3>
                    : level === 4 ? <h4 key={`heading-${i}`} className={className}>{parseInline(text)}</h4>
                    : level === 5 ? <h5 key={`heading-${i}`} className={className}>{parseInline(text)}</h5>
                    : <h6 key={`heading-${i}`} className={className}>{parseInline(text)}</h6>;
                elements.push(heading);
                i++;
                continue;
            }

            // Horizontal rule
            if (line.match(/^(---|\*\*\*|___)$/)) {
                flushList();
                elements.push(<hr key={`hr-${i}`} className="my-4 border-base-300" />);
                i++;
                continue;
            }

            // Blockquote
            if (line.trim().startsWith('>')) {
                flushList();
                const quoteText = line.trim().substring(1).trim();
                elements.push(
                    <blockquote key={`quote-${i}`} className="border-l-4 border-primary pl-4 py-2 my-2 italic text-base-content/80">
                        {parseInline(quoteText)}
                    </blockquote>
                );
                i++;
                continue;
            }

            // Unordered list
            const ulMatch = line.match(/^[\s]*[-*+]\s+(.+)$/);
            if (ulMatch) {
                if (listType !== 'ul') {
                    flushList();
                    listType = 'ul';
                }
                listItems.push(ulMatch[1]);
                i++;
                continue;
            }

            // Ordered list
            const olMatch = line.match(/^[\s]*\d+\.\s+(.+)$/);
            if (olMatch) {
                if (listType !== 'ol') {
                    flushList();
                    listType = 'ol';
                }
                listItems.push(olMatch[1]);
                i++;
                continue;
            }

            // Regular paragraph
            flushList();
            elements.push(
                <p key={`p-${i}`} className="my-2 leading-relaxed">
                    {parseInline(line)}
                </p>
            );
            i++;
        }

        flushList();
        return elements;
    };

    const parseInline = (text: string): React.ReactNode => {
        const parts: React.ReactNode[] = [];
        let remaining = text;
        let key = 0;

        while (remaining) {
            // Bold (** or __)
            const boldMatch = remaining.match(/^(.*?)(\*\*|__)(.+?)\2/);
            if (boldMatch) {
                if (boldMatch[1]) parts.push(boldMatch[1]);
                parts.push(<strong key={key++} className="font-bold">{parseInline(boldMatch[3])}</strong>);
                remaining = remaining.substring(boldMatch[0].length);
                continue;
            }

            // Italic (* or _)
            const italicMatch = remaining.match(/^(.*?)(\*|_)(.+?)\2/);
            if (italicMatch) {
                if (italicMatch[1]) parts.push(italicMatch[1]);
                parts.push(<em key={key++} className="italic">{parseInline(italicMatch[3])}</em>);
                remaining = remaining.substring(italicMatch[0].length);
                continue;
            }

            // Inline code (`)
            const codeMatch = remaining.match(/^(.*?)`(.+?)`/);
            if (codeMatch) {
                if (codeMatch[1]) parts.push(codeMatch[1]);
                parts.push(
                    <code key={key++} className="bg-base-200 px-1.5 py-0.5 rounded text-sm font-mono">
                        {codeMatch[2]}
                    </code>
                );
                remaining = remaining.substring(codeMatch[0].length);
                continue;
            }

            // Links ([text](url))
            const linkMatch = remaining.match(/^(.*?)\[([^\]]+)\]\(([^)]+)\)/);
            if (linkMatch) {
                if (linkMatch[1]) parts.push(linkMatch[1]);
                parts.push(
                    <a
                        key={key++}
                        href={linkMatch[3]}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline"
                    >
                        {linkMatch[2]}
                    </a>
                );
                remaining = remaining.substring(linkMatch[0].length);
                continue;
            }

            // No more special formatting, add the rest
            parts.push(remaining);
            break;
        }

        return parts.length > 0 ? parts : text;
    };

    return (
        <div className={`markdown-content ${className}`}>
            {parseMarkdown(content)}
        </div>
    );
}
