// File: $assets/icons/Message.jsx

import * as React from "react"
import { Svg, Path } from "react-native-svg"

const Message = (props) => (
  <Svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    {...props}
  >
    {/* Biểu tượng hộp thoại chat cơ bản */}
    <Path
      d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
      stroke={props.color || "currentColor"} // Dùng prop color, mặc định là currentColor
      strokeWidth={props.strokeWidth || 2}  // Dùng prop strokeWidth, mặc định là 2
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
)

export default Message