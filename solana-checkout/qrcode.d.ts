declare module 'qrcode' {
  const QR: {
    toDataURL(text: string, options?: { margin?: number; width?: number }): Promise<string>;
  };
  export default QR;
}
