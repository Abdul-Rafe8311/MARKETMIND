import path from "node:path";
import { Document, Font, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { ReactNode } from "react";
import { pdfText } from "@/lib/pdf-text";
import type { FullReport, Margin, Strategy, Theme } from "@/lib/schemas/report";
import { formatCount, formatPrice } from "@/lib/utils";

// The PDF's own font, read from the repo by its real path. The built-in fonts are loaded in a way Vercel's
// file tracing can't see, so they went missing there. next.config.ts includes this folder in the route.
const FONT_FOLDER = path.join(process.cwd(), "fonts");
const FAMILY = "NotoSans";
Font.register({
  family: FAMILY,
  fonts: [
    { src: path.join(FONT_FOLDER, "NotoSans-Regular.ttf"), fontWeight: 400 },
    { src: path.join(FONT_FOLDER, "NotoSans-Bold.ttf"), fontWeight: 700 },
  ],
});

const INK = "#2a0610";
const BURGUNDY = "#5c0f24";
const MUTED = "#6f545b";
const LINE = "#ecdade";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, lineHeight: 1.4, color: INK, fontFamily: FAMILY },
  brand: { alignSelf: "flex-start", backgroundColor: BURGUNDY, padding: 5, color: "#ffffff", fontFamily: FAMILY, fontWeight: 700, fontSize: 11 },
  title: { marginTop: 14, marginBottom: 4, fontSize: 20, lineHeight: 1.3, fontFamily: FAMILY, fontWeight: 700 },
  verdict: { marginTop: 10, backgroundColor: BURGUNDY, color: "#ffffff", padding: 14 },
  verdictText: { fontSize: 26, lineHeight: 1.2, fontFamily: FAMILY, fontWeight: 700 },
  section: { marginTop: 18 },
  heading: { fontSize: 14, fontFamily: FAMILY, fontWeight: 700, marginBottom: 6 },
  bold: { fontFamily: FAMILY, fontWeight: 700 },
  muted: { color: MUTED },
  row: { flexDirection: "row", borderBottom: `1 solid ${LINE}`, paddingVertical: 4 },
  columns: { flexDirection: "row", gap: 20 },
  column: { flex: 1 },
  name: { flex: 1, paddingRight: 10, color: INK, textDecoration: "none" },
  number: { width: 70, textAlign: "right" },
  item: { marginBottom: 6 },
  footer: { position: "absolute", bottom: 18, left: 40, fontSize: 8, color: MUTED },
});

type ReportPdfProps = { title: string; report: FullReport };

export function ReportPdf({ title, report: { verdict, score, result, insights, margin } }: ReportPdfProps) {
  const { market, competitors, reason, notes } = result;
  return (
    <Document title={`${pdfText(title)} - MarketMind`}>
      <Page size="A4" style={styles.page}>
        <Text style={styles.brand}>MarketMind</Text>
        <Text style={styles.title}>{pdfText(title)}: should you sell it?</Text>
        <View style={styles.verdict}>
          <Text style={styles.verdictText}>
            {verdict}, {score} out of 100
          </Text>
          <Text>{pdfText(reason)}</Text>
        </View>

        <PdfSection title="The market">
          <Text>
            {formatCount(market.competitorCount)} competing listings, from {formatPrice(market.minPrice)} to {formatPrice(market.maxPrice)}. Median{" "}
            {formatPrice(market.medianPrice)}.
          </Text>
          <Text>{formatCount(market.reviewVolume)} customer reviews, a sign of demand. Stores don&apos;t publish sales.</Text>
        </PdfSection>

        <PdfSection title="How to win">
          <StrategyText strategy={insights.strategy} margin={margin} />
        </PdfSection>

        <View style={[styles.section, styles.columns]}>
          <Themes title="What they complain about" themes={insights.complaints} />
          <Themes title="What they like" themes={insights.praises} />
        </View>

        <PdfSection title="Who you're up against">
          {competitors.map((item) => (
            <View key={item.link + item.name} style={styles.row} wrap={false}>
              <Link src={item.link} style={styles.name}>
                {pdfText(item.name).slice(0, 90)}, {pdfText(item.store)}
              </Link>
              <Text style={styles.number}>{formatPrice(item.price)}</Text>
              <Text style={styles.number}>{item.reviewCount === null ? "" : `${formatCount(item.reviewCount)} reviews`}</Text>
            </View>
          ))}
        </PdfSection>
        {notes.map((note) => (
          <Text key={note} style={styles.muted}>
            {pdfText(note)}
          </Text>
        ))}
        <Text style={styles.footer} fixed render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
      </Page>
    </Document>
  );
}

function PdfSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.heading} minPresenceAhead={40}>
        {title}
      </Text>
      {children}
    </View>
  );
}

function StrategyText({ strategy, margin }: { strategy: Strategy; margin: Margin | null }) {
  return (
    <>
      <Text style={styles.item}>
        <Text style={styles.bold}>Sell it for {formatPrice(strategy.suggestedPrice)}. </Text>
        {pdfText(strategy.priceRationale)}
      </Text>
      {margin && (
        <Text style={styles.item}>
          <Text style={styles.bold}>
            About {formatPrice(margin.profit)} profit per sale ({margin.percent}%).{" "}
          </Text>
          Based on a typical AliExpress cost of {formatPrice(margin.supplierCost)}, before shipping, ads and fees.
        </Text>
      )}
      <Text style={styles.item}>{pdfText(strategy.angle)}</Text>
      {strategy.hooks.map((hook) => (
        <Text key={hook}>• {pdfText(hook)}</Text>
      ))}
    </>
  );
}

function Themes({ title, themes }: { title: string; themes: Theme[] }) {
  return (
    <View style={styles.column}>
      <Text style={styles.heading}>{title}</Text>
      {themes.length === 0 && <Text style={styles.muted}>Not enough public reviews to summarise.</Text>}
      {themes.map(({ theme, detail, quote }) => (
        <View key={theme} style={styles.item} wrap={false}>
          <Text style={styles.bold}>{capitalise(pdfText(theme))}</Text>
          <Text>{pdfText(detail)}</Text>
          {quote && <Text style={styles.muted}>&ldquo;{pdfText(quote)}&rdquo;</Text>}
        </View>
      ))}
    </View>
  );
}

const capitalise = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
