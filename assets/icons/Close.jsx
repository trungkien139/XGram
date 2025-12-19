import * as React from "react"
import Svg, { Path } from "react-native-svg"

const Close = (props) => (
  <Svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width={props.width || 24}
    height={props.height || 24}
    color={props.color || "#000000"}
    fill="none"
    {...props}
  >
    <Path
        d="M18 6L6 18M6 6l12 12"
        stroke="currentColor"
        strokeWidth={props.strokeWidth || 1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
    />
  </Svg>
)

export default Close;