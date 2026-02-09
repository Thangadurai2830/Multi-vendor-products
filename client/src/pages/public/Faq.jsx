import MainLayout from "../../components/layout/MainLayout";
import SEO from "../../components/seo/SEO";

const Faq = () => {
  const siteUrl = window.location.origin + "/faq";

  const faqs = [
    {
      q: "How do I place an order?",
      a: "Browse products, add items to your cart and complete checkout. You can track your order from your account.",
    },
    {
      q: "How do I become a vendor?",
      a: "Create an account and apply as a vendor from the dashboard. Our team will review your application.",
    },
    {
      q: "How are payments handled?",
      a: "Payments are processed securely and distributed to vendors after orders are confirmed.",
    },
  ];

  return (
    <MainLayout>
      <SEO
        title="FAQ | MultiVendor"
        description="Frequently asked questions about using the MultiVendor marketplace."
        url={siteUrl}
      />
      <section className="bg-white dark:bg-gray-900">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Frequently Asked Questions
          </h1>
          <div className="mt-6 space-y-6">
            {faqs.map((item) => (
              <div
                key={item.q}
                className="border-b border-gray-200 dark:border-gray-800 pb-4"
              >
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                  {item.q}
                </h2>
                <p className="text-gray-600 dark:text-gray-400">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </MainLayout>
  );
};

export default Faq;
