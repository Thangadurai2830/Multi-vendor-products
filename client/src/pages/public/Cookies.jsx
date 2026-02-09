import MainLayout from "../../components/layout/MainLayout";
import SEO from "../../components/seo/SEO";

const Cookies = () => {
  const siteUrl = window.location.origin + "/cookies";

  return (
    <MainLayout>
      <SEO
        title="Cookie Policy | MultiVendor"
        description="Learn how MultiVendor uses cookies and similar technologies."
        url={siteUrl}
      />
      <section className="bg-white dark:bg-gray-900">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Cookie Policy
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-6">
            We use cookies and similar technologies to provide core
            functionality, remember your preferences and improve the marketplace
            experience.
          </p>
          <div className="space-y-4 text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
            <p>
              Some cookies are essential for security and basic features. Others
              are used for analytics and performance so we can understand how
              the platform is used.
            </p>
            <p>
              Where required, we will always ask for your consent before using
              non‑essential cookies.
            </p>
          </div>
        </div>
      </section>
    </MainLayout>
  );
};

export default Cookies;
