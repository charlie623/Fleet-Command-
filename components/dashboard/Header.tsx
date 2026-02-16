import Image from "next/image";

export function Header() {
    return (
        <header className="bg-primary text-white shadow-md">
            <div className="container mx-auto px-4 py-4 flex justify-between items-center">
                <div className="flex items-center gap-3">
                    {/* Logo - assuming we moved it to public/Logo.png */}
                    <div className="bg-white/10 p-1.5 rounded-full">
                        <Image src="/Logo.png" alt="Rusty Oak Logo" width={32} height={32} className="object-contain" />
                    </div>
                    <h1 className="text-xl font-bold tracking-tight">Rusty Oak Fleet</h1>
                </div>

            </div>
        </header>
    );
}
