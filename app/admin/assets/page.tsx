import { Metadata } from "next"
import { AssetsPageClient } from "./page-client"

export const metadata: Metadata = {
  title: "Assets do Site | Admin VaultGG",
}

export default function AssetsPage() {
  return <AssetsPageClient />
}
