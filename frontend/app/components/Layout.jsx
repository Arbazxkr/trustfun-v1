import FooterClient from "./FooterClient";

export default function Layout({ children }) {
  return (
    <div className="relative min-h-screen">
      <main className="pb-14">{children}</main> 
      <FooterClient />
    </div>
  );
}
