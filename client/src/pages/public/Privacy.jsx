import MainLayout from "../../components/layout/MainLayout";
import SEO from "../../components/seo/SEO";

const Privacy = () => {
  const siteUrl = window.location.origin + "/privacy";

  return (
    <MainLayout>
      <SEO
        title="Privacy Policy | MultiVendor"
        description="Understand how MultiVendor collects, uses and protects your personal data."
        url={siteUrl}
      />
      <section className="bg-white dark:bg-gray-900">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Privacy Policy
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-6">
            We take your privacy seriously. This page explains what data we
            collect and how we use it to operate the MultiVendor marketplace.
          </p>
          <div className="space-y-4 text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
            <p>
              We collect information you provide directly, such as account
              details and order information, as well as usage data to help us
              improve the platform.
            </p>
            <p>
              We never sell your personal data. We only share it with trusted
              providers when needed to process payments, ship orders or provide
              support.
            </p>
          </div>
        </div>
      </section>
    </MainLayout>
  );
};

export default Privacy;
