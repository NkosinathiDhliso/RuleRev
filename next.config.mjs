import createMDX from '@next/mdx';
import remarkGfm from 'remark-gfm';
import rehypeSlug from 'rehype-slug';

const withMDX = createMDX({
  extension: /\.mdx?$/,
  options: {
    remarkPlugins: [remarkGfm],
    rehypePlugins: [rehypeSlug],
  },
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The Mano library ships as TypeScript source (github.com/NkosinathiDhliso/mano).
  transpilePackages: ['@rulerev/mano'],
  pageExtensions: ['ts', 'tsx', 'mdx'],
  experimental: {
    mdxRs: false,
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
  },
  async redirects() {
    return [];
  },
};

export default withMDX(nextConfig);
