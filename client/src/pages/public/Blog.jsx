import MainLayout from "../../components/layout/MainLayout";
import SEO from "../../components/seo/SEO";
import { Link } from "react-router-dom";

const Blog = () => {
  const siteUrl = window.location.origin + "/blog";

  const posts = [
    {
      title: "How to Launch a Successful Vendor Store",
      date: "2026-01-12",
      readTime: "6 min read",
    },
    {
      title: "Optimising Product Listings for Better Conversions",
      date: "2025-12-02",
      readTime: "5 min read",
    },
    {
      title: "Building Trust Between Buyers and Vendors",
      date: "2025-10-18",
      readTime: "4 min read",
    },
  ];

  return (
    <MainLayout>
      <SEO
        title="Blog | MultiVendor"
        description="Insights, best practices and product updates from the MultiVendor team."
        url={siteUrl}
      />
      <section className="bg-white dark:bg-gray-900">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Blog
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-8">
            Articles and guides to help you get more from the MultiVendor
            marketplace.
          </p>
          <div className="space-y-6">
            {posts.map((post) => (
              <article
                key={post.title}
                className="border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6 bg-gray-50 dark:bg-gray-900/40"
              >
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  {post.title}
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
                  {post.date} · {post.readTime}
                </p>
                <Link
                  to="#"
                  className="text-sm font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400"
                >
                  Read more
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>
    </MainLayout>
  );
};

export default Blog;
