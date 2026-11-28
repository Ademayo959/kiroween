interface PlaceholderAppProps {
  icon: string
  title: string
  description: string
}

export default function PlaceholderApp({ icon, title, description }: PlaceholderAppProps) {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-4 p-6 bg-[#ECE9D8]">
      <div className="text-6xl">{icon}</div>
      <div className="text-center">
        <h2 className="text-[14px] font-bold text-[#0A246A] mb-1">{title}</h2>
        <p className="text-[11px] text-[#444]">{description}</p>
      </div>
      <div
        className="mt-4 px-4 py-2 text-[11px] text-[#555] rounded-sm border border-[#C0BDB4]"
        style={{
          background: 'linear-gradient(180deg, #FFFFFF, #E4E2D6)',
        }}
      >
        Coming soon...
      </div>
    </div>
  )
}
