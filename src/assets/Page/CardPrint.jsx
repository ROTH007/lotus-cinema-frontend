// HR-4a: the printable employee card, front and back, in the Lotus Cinema identity (black, red, white). Drawn in millimetres so the screen preview, a CR80 plastic
// card printer and an A4 sheet all show the same card. The QR holds ONLY the opaque token (LC1. + 43 random characters): no name, number or link.
// The back is printed in English and Khmer whatever the screen language is.
import React from "react";
import { createPortal } from "react-dom";
import { QRCodeSVG } from "qrcode.react";
import { A4, BRAND, CARD_MM, cardSerial } from "./cardShared";
import { DEPARTMENTS } from "./hrShared";

const mm = (n) => `${n}mm`;
const abs = (o) => ({ position: "absolute", ...o });
const FACE = { width: mm(CARD_MM.w), height: mm(CARD_MM.h), position: "relative", overflow: "hidden", background: BRAND.black, color: "#fff", boxSizing: "border-box", fontFamily: "inherit", lineHeight: 1.2 };
const dep = (e) => (DEPARTMENTS[e.department] ? DEPARTMENTS[e.department] : [e.department, e.department]);

export function CardFront({ emp, photoUrl, card }) {
  const [depEn, depKm] = dep(emp);
  return (
    <div style={FACE} data-testid="card-front">
      <div style={abs({ left: 0, top: 0, right: 0, height: mm(1.2), background: BRAND.red })} />
      <img src="/videos/logo.png" alt="Lotus Cinema" style={abs({ left: mm(3.5), top: mm(2.4), height: mm(11), width: "auto" })} />
      <div style={abs({ right: mm(4), top: mm(4), textAlign: "right" })}>
        <div style={{ fontSize: mm(3.4), fontWeight: 800, letterSpacing: mm(0.5), color: BRAND.red }}>STAFF ID</div>
        <div style={{ fontSize: mm(2.3), color: "#d1d5db", marginTop: mm(0.4) }}>អត្តសញ្ញាណប័ណ្ណបុគ្គលិក</div>
      </div>
      <div style={abs({ left: mm(4), right: mm(4), top: mm(14.8), height: mm(0.35), background: BRAND.red })} />
      <div style={abs({ left: mm(4), top: mm(17.6), width: mm(21), height: mm(28), border: `${mm(0.5)} solid ${BRAND.red}`, borderRadius: mm(1.2), overflow: "hidden", background: BRAND.panel })}>
        {photoUrl ? <img src={photoUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /> : null}
      </div>
      <div style={abs({ left: mm(28.5), top: mm(17.6), width: mm(53), height: mm(28), overflow: "hidden" })}>
        <div style={{ fontSize: mm(4.4), fontWeight: 800, lineHeight: 1.12, wordBreak: "break-word" }}>{emp.fullName}</div>
        {emp.fullNameKm ? <div style={{ fontSize: mm(3.6), color: "#e5e7eb", marginTop: mm(0.6) }}>{emp.fullNameKm}</div> : null}
        <div style={{ fontSize: mm(2.8), fontWeight: 700, color: BRAND.red, textTransform: "uppercase", letterSpacing: mm(0.25), marginTop: mm(1.8) }}>{emp.position}</div>
        <div style={{ fontSize: mm(2.4), color: "#9ca3af", marginTop: mm(0.5) }}>{depEn} · {depKm}</div>
        <div style={{ fontSize: mm(3.6), fontFamily: "ui-monospace, Consolas, monospace", fontWeight: 700, marginTop: mm(2), paddingLeft: mm(1.6), borderLeft: `${mm(0.7)} solid ${BRAND.red}` }}>{emp.number}</div>
      </div>
      <div style={abs({ left: 0, right: 0, bottom: 0, height: mm(5.6), background: BRAND.red, display: "flex", alignItems: "center", justifyContent: "space-between", padding: `0 ${mm(4)}`, fontSize: mm(2.3), fontWeight: 700 })}>
        <span>Lotus Cinema</span><span>{cardSerial(card)}</span>
      </div>
    </div>
  );
}

export function CardBack({ token, card }) {
  const line = { fontSize: mm(2.45), color: "#e5e7eb", marginTop: mm(0.7) };
  const km = { ...line, color: "#9ca3af", marginTop: mm(0.2), fontSize: mm(2.3) };
  return (
    <div style={FACE} data-testid="card-back">
      <div style={abs({ left: 0, top: 0, right: 0, height: mm(1.2), background: BRAND.red })} />
      <div style={abs({ left: mm(5), top: mm(6.5), width: mm(31), height: mm(31), background: "#fff", borderRadius: mm(1.5), display: "flex", alignItems: "center", justifyContent: "center" })}>
        {token ? <QRCodeSVG value={token} level="M" size={256} marginSize={0} bgColor="#ffffff" fgColor="#000000" style={{ width: mm(27), height: mm(27) }} /> : null}
      </div>
      <div style={abs({ left: mm(40), top: mm(6.5), width: mm(41.5) })}>
        <div style={{ fontSize: mm(2.7), fontWeight: 800, letterSpacing: mm(0.3), color: BRAND.red }}>ATTENDANCE · វត្តមាន</div>
        <div style={line}>Show this card to your branch manager to check in and out.</div>
        <div style={km}>សូមបង្ហាញប័ណ្ណនេះដល់អ្នកគ្រប់គ្រងសាខា ដើម្បីកត់ត្រាម៉ោងចូល និងចេញ។</div>
        <div style={{ ...line, marginTop: mm(2.2) }}>If found, please return it to any Lotus Cinema branch.</div>
        <div style={km}>ប្រសិនបើរកឃើញ សូមប្រគល់ជូនសាខា Lotus Cinema ណាមួយ។</div>
        <div style={{ ...line, marginTop: mm(2.2), color: "#fca5a5" }}>Not valid after employment ends.</div>
        <div style={{ ...km, color: "#fca5a5" }}>មិនមានសុពលភាពក្រោយបញ្ចប់ការងារ។</div>
      </div>
      <div style={abs({ left: 0, right: 0, bottom: 0, height: mm(5.6), background: BRAND.red, display: "flex", alignItems: "center", justifyContent: "space-between", padding: `0 ${mm(4)}`, fontSize: mm(2.3), fontWeight: 700 })}>
        <span>LOTUS CINEMA</span><span>{cardSerial(card)}</span>
      </div>
    </div>
  );
}

const mark = (x, y, dx, dy) => (
  <>
    <div style={abs({ left: mm(dx < 0 ? x - 5 : x + CARD_MM.w + 1), top: mm(y + (dy < 0 ? 0 : CARD_MM.h)), width: mm(4), height: mm(0.2), background: "#000" })} />
    <div style={abs({ left: mm(x + (dx < 0 ? 0 : CARD_MM.w)), top: mm(dy < 0 ? y - 5 : y + CARD_MM.h + 1), width: mm(0.2), height: mm(4), background: "#000" })} />
  </>
);
const cutMarks = ({ x, y }) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([dx, dy]) => <React.Fragment key={`${dx}${dy}`}>{mark(x, y, dx, dy)}</React.Fragment>);

// The paper itself, only in the print root: CR80 = one page per face, A4 = one sheet with both faces and cut marks.
export function PrintSheet({ layout, front, back }) {
  if (layout === "A4") {
    return (
      <div style={{ width: mm(A4.w), height: mm(A4.h), position: "relative", background: "#fff", overflow: "hidden", pageBreakAfter: "avoid" }} data-testid="print-a4">
        <div style={abs({ left: mm(A4.front.x), top: mm(A4.front.y) })}>{front}</div>
        <div style={abs({ left: mm(A4.back.x), top: mm(A4.back.y) })}>{back}</div>
        {cutMarks(A4.front)}{cutMarks(A4.back)}
        <div style={abs({ left: mm(A4.front.x), top: mm(A4.front.y - 9), fontSize: mm(2.6), color: "#444" })}>Front · ផ្នែកខាងមុខ</div>
        <div style={abs({ left: mm(A4.back.x), top: mm(A4.back.y - 9), fontSize: mm(2.6), color: "#444" })}>Back · ផ្នែកខាងក្រោយ</div>
      </div>
    );
  }
  return (
    <div data-testid="print-cr80">
      <div style={{ breakAfter: "page", pageBreakAfter: "always" }}>{front}</div>
      <div>{back}</div>
    </div>
  );
}

// Mounted directly under <body> so the print CSS can hide the whole app and show only this. Hidden on screen.
export function PrintRoot({ layout, front, back }) {
  return createPortal(<div id="lotus-card-print" style={{ display: "none" }}><PrintSheet layout={layout} front={front} back={back} /></div>, document.body);
}
