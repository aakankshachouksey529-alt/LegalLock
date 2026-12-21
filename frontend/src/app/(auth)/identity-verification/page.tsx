import OfficerIdForm from "@/modules/identity/OfficerIdForm";
import FaceVerification from "@/modules/identity/FaceVerification";
import IdentityStatus from "@/modules/identity/IdentityStatus";

export default function IdentityVerificationPage() {
  return (
    <main className="container">
      <header className="page-header">
        <p className="eyebrow">LEGALLOCK / MODULE 05</p>
        <h1>Identity Verification</h1>
        <p className="muted">
          Officer ID submission and face verification.
        </p>
      </header>

      <IdentityStatus />
      <div className="verification-grid">
        <OfficerIdForm />
        <FaceVerification />
      </div>

      <p className="notice">
        Verification requests remain subject to backend processing and
        authorized review. Face matching alone does not establish official
        Officer ID authenticity.
      </p>
    </main>
  );
}
