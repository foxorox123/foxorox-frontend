import React from "react";

export default function About() {
  return (
    <div className="main-container">
      <img src="/logo-foxorox.png" alt="Foxorox Logo" className="logo" />
      <h1 className="highlight">About Foxorox</h1>
      <p className="subtitle">
        Foxorox is a quantitative research platform operated by Aerga Sp. z o.o. Its research is informed by the expertise of a mathematician and securities broker with 35 years of financial-market experience.
      </p>
      <h2>Our research approach</h2>
      <p className="subtitle">We use mathematical statistics, financial time-series analysis and machine learning to estimate market states, directional tendencies and possible future scenarios. Like economic forecasting, this research describes conditional estimates under assumptions, not instructions to transact. The research combines time-series modeling, statistical inference, market-state classification, trend and uncertainty assessment, and machine learning where applicable. The precise implementation and model parameters are proprietary.</p>
      <h2>Interpreting the results</h2>
      <p className="subtitle">Foxorox provides general mathematical and statistical market research, not personalized investment advice. Model estimates are uncertain; percentage scores are not calibrated event probabilities unless calibration is explicitly documented. Forecasts and hypothetical simulations are not realized investment returns. In particular, output rankings, model weights and hypothetical thresholds are analytical results, not personalized instructions. Aerga Sp. z o.o. has no authorization to provide investment advice. Individual professional qualifications are distinct from the company’s regulatory status.</p>
      <p className="subtitle">Operator: Aerga Sp. z o.o., Mieruniszki 44, 16-424 Filipów, Poland (KRS 0000432044, NIP 8442350830, REGON 200721130).</p>
    </div>
  );
}