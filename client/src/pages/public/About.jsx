import MainLayout from "../../components/layout/MainLayout";
import SEO from "../../components/seo/SEO";

const About = () => {
  const siteUrl = window.location.origin + "/about";

  return (
    <MainLayout>
      <SEO
        title="About Us | MultiVendor"
        description="Learn more about the MultiVendor marketplace, our mission and how we help buyers and vendors grow together."
        url={siteUrl}
      />
      <section className="bg-white dark:bg-gray-900">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
            About Us
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-6">
            MultiVendor is a modern multi-vendor marketplace that connects
            trusted suppliers with buyers around the world. Our platform is
            designed to make B2B and B2C commerce simple, transparent and
            scalable.
          </p>
          <div className="grid gap-8 md:grid-cols-2">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Our mission
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                We help vendors of all sizes reach new customers while giving
                buyers a single, trusted place to discover quality products,
                compare offers and manage orders.
              </p>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                What we value
              </h2>
              <ul className="list-disc list-inside text-gray-600 dark:text-gray-400 space-y-1">
                <li>Transparent pricing and clear communication</li>
                <li>Secure payments and reliable fulfilment</li>
                <li>Tools that help vendors and buyers grow together</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </MainLayout>
  );
};

export default About;
