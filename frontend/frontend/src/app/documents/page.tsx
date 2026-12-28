import Link from "next/link";

export default function DocumentsPage() {
  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-cyan-700">
              LegalLock / Document Management
            </p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              Documents
            </h1>
            <p className="mt-2 text-slate-500">
              Manage document access and permissions securely.
            </p>
          </div>

          <Link
            href="/requests"
            className="rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700"
          >
            Access Requests
          </Link>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm md:p-12">
          <div className="mx-auto max-w-lg py-10 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-50 text-3xl">
              📁
            </div>
            <h2 className="mt-6 text-xl font-bold text-slate-900">
              Document Management
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              Your document listing will appear here once the document
              management API is connected. You can access pending
              permission requests in the meantime.
            </p>
            <Link
              href="/requests"
              className="mt-6 inline-flex rounded-lg bg-cyan-700 px-6 py-3 text-sm font-semibold text-white hover:bg-cyan-800"
            >
              View Access Requests
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
