import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  AtSign,
  CheckCircle2,
  CircleHelp,
  CircleDashed,
  Hash,
  MessageSquareText,
  UserRound,
} from "lucide-react";

// Public sample values only. The demo never asks for private credentials.
const sample = { email: "demo@briefready.example", code: "BR2027" };
export function DemoLogin({ onEnter }: { onEnter: () => void }) {
  const [email, setEmail] = useState(sample.email);
  const [code, setCode] = useState(sample.code);
  const [error, warn] = useState("");
  const validEmail = email.trim().toLowerCase() === sample.email;
  const validCode = code.trim().toUpperCase() === sample.code;
  function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validEmail || !validCode) {
      warn(
        "Use the sample email and code. Select “Restore demo details” to fill them in.",
      );
      return;
    }
    onEnter();
  }
  return (
    <main className="welcome">
      <section className="welcomeIntro">
        <h1>
          Zero guesswork.
          <br />
          <em>Absolute clarity.</em>
        </h1>
        <p>
          Turn a client message into a brief, a checklist and the questions you
          still need to ask.
        </p>
        <div className="sampleRequest">
          <div className="snippet">
            <MessageSquareText size={20} />
            <q>Build a modern website quickly.</q>
          </div>
          <dl>
            <div>
              <dt className="s0">
                <CheckCircle2 />
                Confirmed
              </dt>
              <dd>A website</dd>
            </div>
            <div>
              <dt className="s1">
                <CircleHelp />
                Unclear
              </dt>
              <dd>“Modern” and “quickly”</dd>
            </div>
            <div>
              <dt className="s2">
                <CircleDashed />
                Missing
              </dt>
              <dd>Pages, features and sign-off</dd>
            </div>
          </dl>
        </div>
      </section>
      <section className="card authCard" aria-labelledby="loginTitle">
        <div className="demoIdentity">
          <UserRound size={18} /> Demo account
        </div>
        <h2 id="loginTitle">Sign in to BriefReady</h2>
        <p>
          The sample details are ready to use. Please keep your personal
          credentials private.
        </p>
        <form onSubmit={signIn} noValidate autoComplete="off">
          <label htmlFor="demo-email">Demo email</label>
          <div className="demoField">
            <AtSign />
            <input
              id="demo-email"
              type="email"
              autoComplete="off"
              spellCheck={false}
              maxLength={70}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                warn("");
              }}
              aria-invalid={!!error && !validEmail}
              aria-describedby={error ? "invalid-demo" : undefined}
            />
          </div>
          <label htmlFor="demo-code">Demo code</label>
          <div className="demoField">
            <Hash />
            <input
              id="demo-code"
              autoComplete="off"
              spellCheck={false}
              maxLength={16}
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                warn("");
              }}
              aria-invalid={!!error && !validCode}
              aria-describedby={error ? "invalid-demo" : undefined}
            />
          </div>
          {error && (
            <div id="invalid-demo" role="alert">
              {error}
            </div>
          )}
          {(email !== sample.email || code !== sample.code) && (
            <button
              type="button"
              className="link refill"
              onClick={() => {
                setEmail(sample.email);
                setCode(sample.code);
                warn("");
              }}
            >
              Restore demo details
            </button>
          )}
          <button className="primary enter" type="submit">
            Continue as demo user <ArrowRight />
          </button>
        </form>
        <small>
          Signing out or refreshing clears this demo and your drafts.
        </small>
      </section>
    </main>
  );
}
