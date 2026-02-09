import MainLayout from "../../components/layout/MainLayout";
import SEO from "../../components/seo/SEO";

const Terms = () => {
  const siteUrl = window.location.origin + "/terms";

  return (
    <MainLayout>
      <SEO
        title="Terms of Service | MultiVendor"
        description="Read the terms and conditions for using the MultiVendor marketplace."
        url={siteUrl}
      />
      <section className="bg-white dark:bg-gray-900">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Terms of Service
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-6">
            By using MultiVendor you agree to these terms, which are designed to
            keep the marketplace fair and secure for buyers and vendors.
          </p>
          <div className="space-y-4 text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
            <p>
              Users must provide accurate information, comply with applicable
              laws and respect other members of the marketplace.
            </p>
            <p>
              Vendors are responsible for the products they list, including
              descriptions, pricing, fulfilment and after‑sales support.
            </p>
          </div>
        </div>
      </section>
    </MainLayout>
  );
};

export default Terms;
