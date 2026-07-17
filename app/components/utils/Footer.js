"use client";

import Link from "next/link";


export default function Footer() {
    return (
        <footer className="text-left p-4 text-sm text-white bg-blue-950">
            <div className="flex flex-col md:flex-row m-15 mb-10 md:gap-48">
                <div className="">
                    <Link href="/" className="block mb-5">
                        Home
                    </Link>
                    <Link href="/properties" className="block mb-5">
                        Properties
                    </Link>
                    <Link href="/about" className="block mb-5">
                        About
                    </Link>
                    <Link href="/contact" className="block mb-5">
                        Contact
                    </Link>
                </div>
                <div className="">
                    <div className="flex gap-2 mb-5">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" />
                        </svg>
                        <a href="mailto:shenmunson@gmail.com">
                            shenmunson@gmail.com
                        </a>
                    </div>
                    <div className="flex gap-2 mb-5">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-4">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z" />
                        </svg>
                        <a href="tel:+14089157587">
                           +1(408)915-7587
                        </a>
                    </div>
                </div>
                <div className="">
                    <div className="flex gap-2 mb-3 font-bold text-lg">
                        Shen Munson Realty
                    </div>
                    <div className="flex gap-2 mb-5">
                        01255451
                    </div>
                </div>
            </div>
        </footer>
    )
}