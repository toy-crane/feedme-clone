import { SignUpForm } from '@/features/auth'

export default async function Page({ searchParams }: PageProps<'/auth/sign-up'>) {
  const { next } = await searchParams

  return (
    <div className="flex w-full flex-1 items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <SignUpForm next={typeof next === 'string' ? next : undefined} />
      </div>
    </div>
  )
}
