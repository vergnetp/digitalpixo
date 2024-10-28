/**
 * SmartLine component that renders a horizontal line with text centered between two lines.
 *
 * @param {Object} style - Optional custom styles for the container div.
 * @param {string} text - Text to display in the center of the horizontal line.
 *
 * @returns {JSX.Element} A styled horizontal line with centered text.
 */
export const SmartLine = ({ style, text }) => {
  return (
    <div className="line-container" style={style}>
      <hr className="line" />
      <span className="line-text">{text}</span>
      <hr className="line" />
    </div>
  );
};
