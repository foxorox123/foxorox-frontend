import React from "react";

export default function FAQ() {
  return (
    <div className="main-container">
      <img src="/logo-foxorox.png" alt="Foxorox Logo" className="logo" />
      <h1 className="highlight">Frequently Asked Questions</h1>
      <div className="subtitle">
        <p>
          <strong>What is Foxorox?</strong><br />
          Foxorox is mathematical and statistical market research software operated by Aerga Sp. z o.o. It analyzes financial time series using statistical methods and machine learning.
        </p>
        <p><strong>Is Foxorox an investment advisor?</strong><br />No. Aerga Sp. z o.o. has no authorization to provide investment advice. Foxorox provides general mathematical and statistical market research, not personalized investment advice. Model estimates are uncertain; percentage scores are not calibrated event probabilities unless calibration is explicitly documented. Forecasts and hypothetical simulations are not realized investment returns.</p>
        <p>
          <strong>Do I need a subscription?</strong><br />
          Some features require a subscription. Three-day, monthly and yearly plans are listed with their price and recurring interval on the plans page.
        </p>
        <p>
          <strong>Can I cancel anytime?</strong><br />
          Yes. Cancel before the next renewal if you do not want further recurring charges.
        </p>
        <p>
          <strong>What if I have issues?</strong><br />
          You can reach out to us via the Contact page.
        </p>
        <p>
          <strong>How does the program work?</strong><br />
          The desktop application fetches stock price data from secure servers and runs a multi-branch machine learning engine. Due to the high number of stocks, multiple iterations, and the complexity of the AI algorithms, it may take up to 5 minutes to complete its model calculations.
        </p>
      </div>
    </div>
  );
}
