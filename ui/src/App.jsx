import { useEffect, useState } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { useReconStore } from "./store";

const queryClient = new QueryClient();

async function fetchLog() {
  const res = await fetch("http://localhost:3001/api/log");
  if (!res.ok) throw new Error("API not reachable");
  return res.json();
}

// Letter by letter type aagum
function Typewriter({ text, speed = 160 }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= text.length) return;
    const t = setTimeout(() => setN(n + 1), speed);
    return () => clearTimeout(t);
  }, [n, text, speed]);
  return (
    <>
      {text.slice(0, n)}
      <span className="cursor">|</span>
    </>
  );
}

// 0 la irundhu count up aagum
function CountUp({ to }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (v === to) return;
    const t = setTimeout(() => setV(v < to ? v + 1 : to), 140);
    return () => clearTimeout(t);
  }, [v, to]);
  return <>{v}</>;
}

function Badge({ conflict }) {
  return (
    <span className={conflict ? "badge bad" : "badge good"}>
      {conflict ? "⚠ Conflict" : "✓ No conflict"}
    </span>
  );
}

function Flow({ conflict }) {
  const steps = [
    "Question received",
    "Rules checked",
    conflict ? "Conflict found" : "No conflict",
    conflict ? "Guided next step" : "Answered",
  ];
  return (
    <div className="flow">
      {steps.map((s, i) => (
        <div
          key={s}
          style={{ "--i": i + 1 }}
          className={
            i === 2 && conflict
              ? "flow-step pop hot"
              : "flow-step pop"
          }
        >
          <span className="flow-num">{i + 1}</span>
          {s}
        </div>
      ))}
    </div>
  );
}

function Screen() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["log"],
    queryFn: fetchLog,
    refetchInterval: 3000,
  });
  const { selectedId, select } = useReconStore();

  if (isLoading) return <p className="msg">Loading...</p>;
  if (error)
    return (
      <p className="msg">
        Could not reach the API. Is <code>node api.js</code> running?
      </p>
    );
  if (!data.length)
    return <p className="msg">No checks yet. Run node test.js first.</p>;

  const selected = data.find((e) => e.id === selectedId) ?? data[0];
  const v = selected.verdict;
  const conflicts = data.filter((e) => e.verdict?.conflict).length;

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <div className="logo">R</div>
          <div>
            <h1 className="title">
              <Typewriter text="Recon" />
            </h1>
            <p className="sub reveal" style={{ "--i": 8 }}>
              Keeps AI use aligned with how Northwind works
            </p>
          </div>
        </div>
        <div className="stats">
          <div className="stat reveal" style={{ "--i": 6 }}>
            <b>
              <CountUp to={data.length} />
            </b>
            <span>checks</span>
          </div>
          <div className="stat reveal" style={{ "--i": 7 }}>
            <b>
              <CountUp to={conflicts} />
            </b>
            <span>conflicts caught</span>
          </div>
        </div>
      </header>

      <div className="layout">
        <aside className="list">
          <p className="label">Recent checks</p>
          {data.map((e, idx) => (
            <button
              key={e.id}
              style={{ "--i": idx + 3 }}
              className={e.id === selected.id ? "item reveal active" : "item reveal"}
              onClick={() => select(e.id)}
            >
              <span className="q">{e.question}</span>
              <div className="row">
                {e.verdict && <Badge conflict={e.verdict.conflict} />}
                <span className="time">
                  {new Date(e.time).toLocaleString()}
                </span>
              </div>
            </button>
          ))}
        </aside>

        {/* key badalaa, click pannum bodhu animation thirumba odum */}
        <main className="detail" key={selected.id}>
          <p className="label reveal" style={{ "--i": 0 }}>
            Question
          </p>
          <h2 className="reveal" style={{ "--i": 1 }}>
            {selected.question}
          </h2>

          {v ? (
            <>
              <Flow conflict={v.conflict} />

              {v.conflict ? (
                <>
                  <div className="section reveal" style={{ "--i": 6 }}>
                    <p className="label">Rule that applies</p>
                    <code className="rule">{v.rule}</code>
                  </div>

                  <div className="callout warn reveal" style={{ "--i": 7 }}>
                    <p className="label">Why this rule exists</p>
                    <p>{v.reason}</p>
                  </div>

                  <div className="section">
                    <p className="label reveal" style={{ "--i": 8 }}>
                      Think it through
                    </p>
                    <div className="qs">
                      {(v.questions || []).map((q, i) => (
                        <div
                          className="qcard reveal"
                          style={{ "--i": 9 + i }}
                          key={i}
                        >
                          <span className="qnum">{i + 1}</span>
                          <p>{q}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="callout ok reveal" style={{ "--i": 12 }}>
                    <p className="label">Correct next step</p>
                    <p>{v.next_step}</p>
                  </div>
                </>
              ) : (
                <div className="callout ok reveal" style={{ "--i": 6 }}>
                  <p className="label">Answer</p>
                  <p>{v.answer}</p>
                </div>
              )}
            </>
          ) : (
            <div className="section reveal" style={{ "--i": 3 }}>
              <p className="label">Reply (older entry)</p>
              <pre>{selected.reply}</pre>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Screen />
    </QueryClientProvider>
  );
}