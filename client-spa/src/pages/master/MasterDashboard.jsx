import { createElement, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  LayoutDashboard,
  Folders,
  Flag,
  Users,
  Wallet,
  RefreshCw,
  LogOut,
  ShieldCheck,
  ArrowUpRight,
  UserCheck,
} from "lucide-react";
import { api } from "../../api/client";
import { useAuth } from "../../auth/AuthContext";
import Brand from "../../components/Brand";
import LoadingState from "../../components/LoadingState";
import MasterDirectory from "./MasterDirectory";
import MasterPayments, { PaymentCharts } from "./MasterPayments";
import "./master.css";

const sections = {
  Overview: LayoutDashboard,
  Projects: Folders,
  Milestones: Flag,
  Developers: Users,
  Payments: Wallet,
};
const notes = {
  Overview: "All projects, assignments and simulated payments.",
  Projects: "Expand a project to see its milestones and assigned developers.",
  Milestones: "Track each assignment, consultant, due date and agreed amount.",
  Developers:
    "Expand a profile to see assigned milestones and coordinated projects.",
  Payments:
    "Compare simulated payments in USD. Your selection does not change any project.",
};

export default function MasterDashboard() {
  const { logout } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = params.get("view");
  const view = Object.hasOwn(sections, tab) ? tab : "Overview";
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const [revision, setRevision] = useState(0);
  const [selection, setSelection] = useState(null);
  const [consultantsOnly, setConsultantsOnly] = useState(false);

  function open(section, consultants = false) {
    setConsultantsOnly(consultants);
    setParams(section === "Overview" ? {} : { view: section });
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    document.title = view + " · Master · Smarter DAO";
    return () => {
      document.title = "Smarter DAO";
    };
  }, [view]);
  useEffect(() => {
    const controller = new AbortController();
    async function refresh() {
      try {
        const result = await api.get("/api/master", {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setData(result.data);
          setError("");
        }
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message);
      } finally {
        if (!controller.signal.aborted) setBusy(false);
      }
    }
    refresh();
    return () => controller.abort();
  }, [revision]);

  const { projects = [], developers = [] } = data || {};
  const milestones = projects.flatMap((project) =>
    project.milestones.map((m) => ({ ...m, project })),
  );
  const payments = milestones.filter((m) => m.payment);
  const consultants = developers.filter((d) => d.canConsult);
  const metrics = [
    [
      "Projects",
      Folders,
      projects.length,
      projects.filter((p) => p.status === "Completed").length + " completed",
      "var(--violet)",
    ],
    [
      "Milestones",
      Flag,
      milestones.length,
      milestones.filter((m) => m.status === "MilestoneCompleted").length +
        " completed",
      "var(--mint)",
    ],
    [
      "Developers",
      Users,
      developers.length,
      developers.filter((d) => milestones.some((m) => m.developer?.id === d.id))
        .length + " with assignments",
      "var(--blue)",
    ],
    [
      "Consultants",
      UserCheck,
      consultants.length,
      "Enabled to coordinate",
      "var(--amber)",
    ],
  ];
  return (
    <div className="mx">
      <header className="mx-top">
        <div className="mx-wrap">
          <Brand />
          <nav aria-label="Master workspace">
            {Object.entries(sections).map(([title, Icon]) => (
              <button
                key={title}
                aria-current={title === view ? "page" : undefined}
                onClick={() => open(title)}
              >
                {createElement(Icon, { size: 16 })}
                {title}
              </button>
            ))}
          </nav>
          <div className="mx-profile">
            <ShieldCheck size={17} />
            Master
            <button
              className="btn"
              aria-label="Log out"
              title="Log out"
              onClick={logout}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>
      <main className="mx-wrap">
        <div className="mx-intro">
          <div>
            <h1>{view === "Overview" ? "Portfolio overview" : view}</h1>
            <p>{notes[view]}</p>
          </div>
          <button
            className="btn"
            aria-label="Refresh"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              setRevision((n) => n + 1);
            }}
          >
            <RefreshCw size={15} />
            <span>Refresh</span>
          </button>
        </div>
        {error && (
          <p className="feedback feedback-error" role="alert">
            {error} {data && "Showing the last available data."}
          </p>
        )}
        {!data && busy && <LoadingState />}
        {data && (
          <>
            {view === "Overview" && (
              <>
                <div className="mx-metrics">
                  {metrics.map(([title, Icon, count, note, color]) => (
                    <button
                      key={title}
                      className="mx-card"
                      style={{ "--accent": color }}
                      onClick={() =>
                        title === "Consultants"
                          ? open("Developers", true)
                          : open(title)
                      }
                    >
                      <span>
                        <i>
                          {createElement(Icon, { size: 18 })}
                        </i>
                        {title}
                        <ArrowUpRight size={16} />
                      </span>
                      <strong>{count}</strong>
                      <small>{note}</small>
                    </button>
                  ))}
                </div>
                <PaymentCharts
                  rows={payments}
                  onExplore={() => open("Payments")}
                />
              </>
            )}
            {view === "Payments" ? (
              <MasterPayments
                rows={payments}
                selection={selection}
                setSelection={setSelection}
              />
            ) : (
              <MasterDirectory
                key={view + consultantsOnly}
                view={view}
                projects={projects}
                developers={developers}
                milestones={milestones}
                consultantsOnly={consultantsOnly}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
