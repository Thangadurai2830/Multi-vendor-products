import MainLayout from "../../components/layout/MainLayout";
import SEO from "../../components/seo/SEO";
import Button from "../../components/common/Button";

const Careers = () => {
  const siteUrl = window.location.origin + "/careers";

  const roles = [
    {
      title: "Senior Full‑Stack Engineer",
      location: "Remote",
      type: "Full‑time",
    },
    {
      title: "Product Designer",
      location: "Remote / Hybrid",
      type: "Full‑time",
    },
    {
      title: "Customer Success Specialist",
      location: "Remote",
      type: "Full‑time",
    },
  ];

  return (
    <MainLayout>
      <SEO
        title="Careers | MultiVendor"
        description="Join the MultiVendor team and help build the next generation multi-vendor marketplace."
        url={siteUrl}
      />
      <section className="bg-white dark:bg-gray-900">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Careers
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-8">
            We&apos;re always looking for people who are passionate about
            marketplaces, commerce and building great products for vendors and
            buyers.
          </p>
          <div className="space-y-4">
            {roles.map((role) => (
              <div
                key={role.title}
                className="border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between bg-gray-50 dark:bg-gray-900/40"
              >
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {role.title}
                  </h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {role.location} · {role.type}
                  </p>
                </div>
                <Button variant="outline" size="sm" className="mt-4 sm:mt-0">
                  View details
                </Button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </MainLayout>
  );
};

export default Careers;
