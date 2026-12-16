import { Converter } from "@/components/converter";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-3 sm:px-6">
      <Converter />
    </main>
  );
}
