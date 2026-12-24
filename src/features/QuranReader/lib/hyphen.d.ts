declare module 'hyphen/*' {
  const pattern: { hyphenateSync: (text: string, options: { hyphenChar: string }) => string }
  export default pattern
}
