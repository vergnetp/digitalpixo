import React, { useState, useEffect } from "react";

export let debug; // Declare the debug function

export const Debug = ({ show = true, states = [] }) => {
  const [messages, setMessages] = useState([]);

  debug = (message) => {
    const timestampedMessage = {
      message,
      time: new Date(),
    };
    setMessages((prevMessages) => [...prevMessages, timestampedMessage]);
  };

  const resetMessages = () => setMessages([]);

  if (process.env.NEXT_PUBLIC_APP_ENV === "prod" || !show) return null;

  return (
    <div className="container my-4">
      <div className="row">
        {/* States Section */}
        <div className="col-md-6">
          <h5>States</h5>
          <textarea
            className="form-control"
            rows="10"
            readOnly
            value={states
              .map((state) => `${state.name}: ${JSON.stringify(state.value)}`)
              .join("\n")}
            style={{ overflowY: "scroll" }}
          />
        </div>

        {/* Messages Section */}
        <div className="col-md-6">
          <h5>
            Messages{" "}
            <button className="btn btn-success" onClick={resetMessages}>
              Reset
            </button>
          </h5>
          <textarea
            className="form-control"
            rows="10"
            readOnly
            value={messages
              .map(
                (message) =>
                  `[${message.time.toLocaleTimeString()}] ${message.message}`
              )
              .join("\n")}
            style={{ overflowY: "scroll" }}
          />
        </div>
      </div>
    </div>
  );
};
