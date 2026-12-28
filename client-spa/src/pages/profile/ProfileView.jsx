import { RefreshCw } from "lucide-react";
import LoadingState from "../../components/LoadingState";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import ClientLayout from "../../components/ClientLayout";
import DeveloperLayout from "../../components/DeveloperLayout";

function Fields({ items }) {
  return (
    <dl className="profile-details">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value || <span className="muted">Not provided</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

function Tags({ value }) {
  const tags = (value || "")
    .split(/[,;\n]/)
    .map((tag) => tag.trim())
    .filter(Boolean);
  return tags.length ? (
    <div className="profile-tags">
      {tags.map((tag, index) => (
        <span key={`${tag}:${index}`}>{tag}</span>
      ))}
    </div>
  ) : (
    <p className="muted">Not provided yet.</p>
  );
}

function Ratings({ ratings, developer }) {
  const average = ratings.length
    ? ratings.reduce((total, rating) => total + rating.score, 0) / ratings.length
    : null;
  return (
    <section className="project-show-card profile-reviews">
      <div className="profile-section-heading">
        <div>
          <span className="card-kicker">REPUTATION</span>
          <h2>Ratings received</h2>
        </div>
        <span className="profile-count">
          {ratings.length} {ratings.length === 1 ? "review" : "reviews"}
        </span>
      </div>
      {average !== null ? (
        <>
          <div className="profile-rating-summary">
            <strong>
              {average.toFixed(1)}
              <small> / 5</small>
            </strong>
            <div>
              <span className="profile-average-stars" aria-hidden="true">
                ★★★★★<span style={{ width: `${(average / 5) * 100}%` }}>★★★★★</span>
              </span>
              <p className="muted">
                Average across {ratings.length}{" "}
                {ratings.length === 1 ? "rating" : "ratings"}
              </p>
            </div>
          </div>
          <div className="profile-review-list">
            {ratings.map((rating) => (
              <article className="profile-review" key={rating.id}>
                <div className="profile-section-heading">
                  <strong>{rating.evaluator.name}</strong>
                  <span
                    className="rating-score"
                    aria-label={`${rating.score} out of 5 stars`}
                  >
                    {"★".repeat(rating.score)}
                    {"☆".repeat(5 - rating.score)}
                  </span>
                </div>
                <p className="muted">
                  {rating.kind === "ClientToConsultant"
                    ? "Consultant rating · From client"
                    : "Developer rating · From consultant"}
                </p>
                <Link
                  className="delivery-link"
                  to={`${developer ? "/dev" : ""}/projects/${rating.project.id}`}
                >
                  {rating.project.title}
                </Link>
              </article>
            ))}
          </div>
        </>
      ) : (
        <div className="empty-state">
          <p>{developer ? "Your reputation starts here" : "About project ratings"}</p>
          <p className="muted">
            {developer
              ? "Ratings from clients and consultants will appear here after a completed project has been reviewed."
              : "Clients do not receive ratings in the current workflow. You can rate your consultant once your project is completed."}
          </p>
        </div>
      )}
    </section>
  );
}

export default function ProfileView({ developer = false }) {
  const Layout = developer ? DeveloperLayout : ClientLayout;
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api
      .get("/api/profile")
      .then(({ data }) => {
        if (active) setProfile(data.profile);
      })
      .catch((err) => {
        if (active) setError(err.message || "Could not load profile.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [attempt]);
  const refresh = () => setAttempt((value) => value + 1);
  const initials = (profile?.name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  return (
    <Layout>
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">My profile</h1>
          <p className="muted">Your information, experience and project reputation.</p>
        </div>
        <div className="dashboard-header-actions">
          <button className="btn pill" disabled={loading} onClick={refresh}>
            <RefreshCw aria-hidden="true" size={15} /> Refresh
          </button>
          <Link
            className="btn green pill"
            to={developer ? "/dev/profile/edit" : "/profile/edit"}
          >
            Edit profile
          </Link>
        </div>
      </div>
      {loading ? (
        <LoadingState label="Loading profile…" />
      ) : error ? (
        <div className="feedback feedback-error" role="alert">
          <p>{error}</p>
          <button className="btn pill" onClick={refresh}>
            Retry
          </button>
        </div>
      ) : !profile ? (
        <div className="empty-state">No profile data found.</div>
      ) : (
        <div className="profile-page">
          <section className="project-show-card profile-hero">
            <div className="profile-identity">
              <div className="profile-avatar">
                {profile.avatarUrl ? <img src={profile.avatarUrl} alt="" /> : initials}
              </div>
              <div>
                <span className="card-kicker">
                  {developer ? "DEVELOPER PROFILE" : "CLIENT PROFILE"}
                </span>
                <h2>{profile.name || "Unnamed user"}</h2>
                <p className="muted">{profile.email}</p>
              </div>
            </div>
            <div className="profile-hero-footer">
              <span className="profile-tag">
                {developer
                  ? profile.developerRole || "Developer"
                  : profile.companyName || "Client"}
              </span>
              {profile.location && <span className="muted">{profile.location}</span>}
              {developer && profile.canConsult && (
                <span className="status-badge status-success">Consultant enabled</span>
              )}
            </div>
          </section>
          <div className="profile-columns">
            <div className="profile-column">
              <section className="project-show-card">
                <span className="card-kicker">
                  {developer ? "INTRODUCTION" : "ORGANIZATION"}
                </span>
                <h2>{developer ? "About me" : "About the organization"}</h2>
                <p className="preserve-lines profile-prose">
                  {(developer ? profile.bio : profile.description) ||
                    "No description provided yet."}
                </p>
                {developer && (
                  <>
                    <h3 className="profile-subheading">Background & experience</h3>
                    <p className="preserve-lines profile-prose">
                      {profile.background || "No background provided yet."}
                    </p>
                  </>
                )}
              </section>
              {developer && (
                <section className="project-show-card">
                  <span className="card-kicker">EXPERTISE</span>
                  <h2>Skills & languages</h2>
                  <h3 className="profile-subheading">Skills</h3>
                  <Tags value={profile.skills} />
                  <h3 className="profile-subheading">Spoken languages</h3>
                  <Tags value={profile.languages} />
                </section>
              )}
              <Ratings ratings={profile.ratingsReceived || []} developer={developer} />
            </div>
            <div className="profile-column">
              <section className="project-show-card">
                <span className="card-kicker">DETAILS</span>
                <h2>
                  {developer ? "Professional information" : "Organization information"}
                </h2>
                <Fields
                  items={
                    developer
                      ? [
                          ["Role", profile.developerRole],
                          ["Availability", profile.availability],
                          ["Location", profile.location],
                          ["GitHub username", profile.githubUsername],
                          ["Portfolio", profile.portfolioUrl],
                        ]
                      : [
                          ["Company / Organization", profile.companyName],
                          ["Department", profile.department],
                          ["Location", profile.location],
                          ["Website", profile.website],
                        ]
                  }
                />
              </section>
              {developer && (
                <section className="project-show-card profile-consultant">
                  <span className="card-kicker">PROJECT COORDINATION</span>
                  <h2>Consultant availability</h2>
                  <p>
                    {profile.canConsult
                      ? "Enabled for consultant assignments"
                      : "Developer assignments only"}
                  </p>
                  <p className="muted">
                    {profile.canConsult
                      ? "Keep your name, role, skills, background, languages and availability complete to receive proposals."
                      : "You can enable consultant assignments when editing your profile."}
                  </p>
                </section>
              )}
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
