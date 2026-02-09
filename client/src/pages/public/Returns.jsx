import MainLayout from "../../components/layout/MainLayout";
import SEO from "../../components/seo/SEO";

const Returns = () => {
  const siteUrl = window.location.origin + "/returns";

  return (
    <MainLayout>
      <SEO
        title="Returns & Refunds | MultiVendor"
        description="Understand how returns and refunds work on the MultiVendor marketplace."
        url={siteUrl}
      />
      <section className="bg-white dark:bg-gray-900">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Returns &amp; Refunds
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-6">
            We want you to be happy with every purchase. If something isn&apos;t
            right, we&apos;ll help you work with the vendor to make it right.
          </p>
          <div className="space-y-4 text-gray-600 dark:text-gray-400">
            <p>
              Each vendor defines their own return policy, including time frames
              and conditions. You can see this information on the product detail
              page and in your order details.
            </p>
            <p>
              If you need help with a return or refund, contact our support team
              and we&apos;ll guide you through the process.
            </p>
          </div>
        </div>
      </section>
    </MainLayout>
  );
};

export default Returns;
