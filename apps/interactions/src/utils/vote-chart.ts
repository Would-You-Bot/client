import type { VoteCounts } from "@would-you/domain";

const CHART_URL = "https://quickchart.io/chart";

export const voteChartUrl = (labels: readonly [string, string], { one, two }: VoteCounts): string => {
  const slices = [
    { label: labels[0], color: "#0091ff", votes: one },
    { label: labels[1], color: "#f00404", votes: two },
  ];
  const cast = slices.filter(({ votes }) => votes > 0);
  const shown = cast.length === 0 ? slices.map((slice) => ({ ...slice, votes: 1 })) : cast;
  const chart = {
    type: "outlabeledPie",
    data: {
      labels: shown.map(({ label }) => label),
      datasets: [{ backgroundColor: shown.map(({ color }) => color), data: shown.map(({ votes }) => votes) }],
    },
    options: {
      plugins: {
        legend: false,
        outlabels: {
          text: "%l %p",
          color: "white",
          stretch: 35,
          font: { resizable: true, minSize: 12, maxSize: 18 },
        },
      },
    },
  };
  const query = new URLSearchParams({
    v: "2",
    w: "750",
    h: "750",
    bkg: "#2F3136",
    c: JSON.stringify(chart),
  });
  return `${CHART_URL}?${query}`;
};
