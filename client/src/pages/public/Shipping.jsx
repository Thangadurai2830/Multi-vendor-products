import MainLayout from "../../components/layout/MainLayout";
import SEO from "../../components/seo/SEO";

const Shipping = () => {
  const siteUrl = window.location.origin + "/shipping";

  return (
    <MainLayout>
      <SEO
        title="Shipping Information | MultiVendor"
        description="Learn how shipping works on the MultiVendor marketplace, including delivery times and costs."
        url={siteUrl}
      />
      <section className="bg-white dark:bg-gray-900">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Shipping Information
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-6">
            Delivery times and costs may vary depending on the vendor, product
            and your location.
          </p>
          <div className="space-y-4 text-gray-600 dark:text-gray-400">
            <p>
              Vendors specify their own shipping options, including carriers and
              pricing.
            </p>
            <p>
              At checkout you&apos;ll see the available options for each item in
              your cart, including estimated delivery dates.
            </p>
          </div>
        </div>
      </section>
    </MainLayout>
  );
};

export default Shipping;
