import MainLayout from "../../components/layout/MainLayout";
import SEO from "../../components/seo/SEO";

const SupportHelp = () => {
  const siteUrl = window.location.origin + "/help";

  return (
    <MainLayout>
      <SEO
        title="Help Center | MultiVendor"
        description="Get help with orders, vendor accounts, payments and more in the MultiVendor Help Center."
        url={siteUrl}
      />
      <section className="bg-white dark:bg-gray-900">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Help Center
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-6">
            Find quick answers to the most common questions. For anything else,
            reach out to our support team.
          </p>
          <div className="grid gap-8 md:grid-cols-2">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                Buyers
              </h2>
              <ul className="list-disc list-inside text-gray-600 dark:text-gray-400 space-y-1">
                <li>How to track your orders</li>
                <li>Managing returns and refunds</li>
                <li>Updating your account details</li>
              </ul>
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                Vendors
              </h2>
              <ul className="list-disc list-inside text-gray-600 dark:text-gray-400 space-y-1">
                <li>Getting started as a vendor</li>
                <li>Managing inventory and pricing</li>
                <li>Understanding payouts and invoices</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </MainLayout>
  );
};

export default SupportHelp;
