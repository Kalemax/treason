import { CardBack, CardFace, PlayingCard, RoleAvatar, RoleIcon } from "@/components/cards";
import { CardVariant } from "@/components/cards/CardVariant";
import { PORTRAITS } from "@/components/cards/portraits";
import { Coin, Coins } from "@/components/Coins";
import { ALL_ROLES, ROLES } from "@/lib/roles";
import { RIVAL_COURT } from "@/lib/variants/rivalCourt";

/** The classic five, then the Rival Court's five rivals. */
const GALLERY_ROLES = [...ALL_ROLES, ...RIVAL_COURT];

const CSS = `
.gallery { padding: 24px; display: flex; flex-direction: column; gap: 28px; }
.gallery h2 { margin: 0 0 10px; font-size: 1rem; color: var(--gold-2); }
.gallery section { display: flex; flex-direction: column; }
.g-row { display: flex; gap: 18px; align-items: flex-end; flex-wrap: wrap; }
.g-cell { display: flex; flex-direction: column; gap: 6px; align-items: center; font-size: 11px; color: var(--muted); }
.g-portrait { width: 320px; height: 400px; border-radius: 8px; overflow: hidden; }
.g-portrait svg { display: block; width: 100%; height: 100%; }
.g-felt { background: radial-gradient(ellipse at center, var(--felt-hi), var(--felt-lo)); padding: 20px; border-radius: 16px; }
.g-w { flex: none; }
`;

/**
 * Every piece of card and coin art at every size it is used. Pure markup with no client
 * behaviour, so it renders both at /dev/cards and through scripts/gallery.tsx (static HTML).
 * Element ids (#role-magnate, #backs, #coins, #lineup ...) are stable screenshot targets.
 */
export function CardGallery() {
  return (
    <div className="gallery">
      <style>{CSS}</style>

      <section id="lineup">
        <h2>The ten characters, in hand (lg): classics, then rivals</h2>
        <div className="g-row g-felt">
          {GALLERY_ROLES.map((r) => (
            <PlayingCard key={r} role={r} size="lg" />
          ))}
          <PlayingCard role={null} size="lg" />
        </div>
      </section>

      <section id="lineup-small">
        <h2>Small (sm) and medium (md), as seen across the table</h2>
        <div className="g-row g-felt">
          {GALLERY_ROLES.map((r) => (
            <PlayingCard key={r} role={r} size="sm" />
          ))}
          <PlayingCard role={null} size="sm" />
          <PlayingCard role="shade" size="sm" lost />
          {GALLERY_ROLES.map((r) => (
            <PlayingCard key={r} role={r} size="md" />
          ))}
          <PlayingCard role={null} size="md" />
        </div>
      </section>

      <section id="rose-thorn">
        <h2>Rose &amp; Thorn: the Confessor (rose-thorn, then reworked), lg / md / sm</h2>
        <div className="g-row g-felt">
          <PlayingCard role="confessor" size="lg" />
          <CardVariant value="rose-thorn-confessor">
            <PlayingCard role="confessor" size="lg" />
            <PlayingCard role="confessor" size="md" />
          </CardVariant>
          <PlayingCard role="confessor" size="sm" />
          <PlayingCard role="confessor" size="sm" lost />
        </div>
      </section>

      {GALLERY_ROLES.map((r) => {
        const Portrait = PORTRAITS[r];
        return (
          <section key={r} id={`role-${r}`}>
            <h2>
              {ROLES[r].name} — {ROLES[r].epithet}
            </h2>
            <div className="g-row">
              <div className="g-cell">
                <div className="g-portrait" id={`portrait-${r}`}>
                  <Portrait />
                </div>
                raw portrait (200x250)
              </div>
              <div className="g-cell">
                <PlayingCard role={r} size="xl" />
                xl
              </div>
              <div className="g-cell">
                <PlayingCard role={r} size="lg" />
                lg
              </div>
              <div className="g-cell">
                <PlayingCard role={r} size="md" />
                md
              </div>
              <div className="g-cell">
                <PlayingCard role={r} size="sm" />
                sm
              </div>
              <div className="g-cell">
                <PlayingCard role={r} size="lg" lost />
                lost
              </div>
              <div className="g-cell">
                <PlayingCard role={r} size="sm" lost />
                lost sm
              </div>
              <div className="g-cell">
                <div className="g-row">
                  <RoleAvatar role={r} size={64} />
                  <RoleAvatar role={r} size={40} />
                  <RoleAvatar role={r} size={28} />
                  <RoleIcon role={r} />
                </div>
                avatar 64 / 40 / 28, icon
              </div>
            </div>
          </section>
        );
      })}

      <section id="backs">
        <h2>Card back</h2>
        <div className="g-row g-felt">
          <div className="g-w" style={{ width: 320 }}>
            <CardBack />
          </div>
          <PlayingCard role={null} size="xl" />
          <PlayingCard role={null} size="lg" />
          <PlayingCard role={null} size="md" />
          <PlayingCard role={null} size="sm" />
          <PlayingCard role={null} size="sm" />
        </div>
      </section>

      <section id="states">
        <h2>Card states: pickable, selected, lost</h2>
        <div className="g-row g-felt">
          <PlayingCard role="magnate" size="lg" onPick={() => {}} />
          <PlayingCard role="corsair" size="lg" onPick={() => {}} selected />
          <PlayingCard role="envoy" size="lg" lost />
          <PlayingCard role="warden" size="md" onPick={() => {}} />
          <PlayingCard role="shade" size="md" onPick={() => {}} selected />
          <div className="g-w" style={{ width: 150 }}>
            <CardFace role="shade" />
          </div>
        </div>
      </section>

      <section id="coins">
        <h2>Coins</h2>
        <div className="g-row g-felt" style={{ alignItems: "center" }}>
          <span style={{ fontSize: 96 }}>
            <Coin />
          </span>
          <span style={{ fontSize: 40 }}>
            <Coin />
          </span>
          <span style={{ fontSize: 20 }}>
            <Coin />
          </span>
          <span style={{ fontSize: 14 }}>
            <Coin />
          </span>
        </div>
        <div className="g-row" style={{ marginTop: 14, alignItems: "center" }}>
          {[0, 1, 2, 3, 5, 7, 10, 12].map((n) => (
            <Coins key={n} n={n} size="lg" />
          ))}
        </div>
        <div className="g-row" style={{ marginTop: 14, alignItems: "center" }}>
          {[0, 1, 2, 3, 5, 7, 10, 12].map((n) => (
            <Coins key={n} n={n} size="md" />
          ))}
        </div>
        <div className="g-row" style={{ marginTop: 14, alignItems: "center" }}>
          {[0, 1, 2, 3, 5, 7, 10, 12].map((n) => (
            <Coins key={n} n={n} size="sm" />
          ))}
        </div>
      </section>

      <section id="primitives">
        <h2>Theme primitives</h2>
        <div className="g-row" style={{ alignItems: "center" }}>
          <button className="btn">Default</button>
          <button className="btn primary">Primary</button>
          <button className="btn danger">Danger</button>
          <button className="btn ghost">Ghost</button>
          <button className="btn tiny">Tiny</button>
          <button className="btn" disabled>
            Disabled
          </button>
          {GALLERY_ROLES.map((r) => (
            <button key={r} className="btn role" style={{ ["--role" as string]: ROLES[r].color, ["--role-accent" as string]: ROLES[r].accent }}>
              <RoleIcon role={r} /> {ROLES[r].name}
            </button>
          ))}
          <span className="badge">host</span>
          <span className="badge bot">bot</span>
          <span className="badge gold">gold</span>
          <span className="badge danger">exiled</span>
        </div>
        <div className="g-row" style={{ marginTop: 14 }}>
          <div className="panel" style={{ width: 260 }}>
            <h3>Panel</h3>
            <p className="muted">Velvet surface for anything floating over the room.</p>
            <input placeholder="Text input" />
          </div>
        </div>
      </section>
    </div>
  );
}
