export default function Avatar({ name, large }: { name: string; large?: boolean }) {
  return (
    <span aria-hidden="true" className={`flex flex-none items-center justify-center rounded-full bg-ink font-bold text-white ${large ? "size-20 text-3xl" : "size-11 text-lg"}`}>
      {name.charAt(0).toUpperCase()}
    </span>
  );
}
