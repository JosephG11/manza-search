import React from 'react'

type ContainerLayoutProps = {
  id: string
  title: React.ReactNode
  toolbar?: React.ReactNode
  isEmpty: boolean
  empty?: React.ReactNode
  children?: React.ReactNode
}

// Frame of a container section (RFC 009 phase 3): title bar + horizontal row of library cards,
// same look as Payload's Books/Images resource sections.
export function ContainerLayout({
  id,
  title,
  toolbar,
  isEmpty,
  empty,
  children,
}: ContainerLayoutProps) {
  return (
    <section className="my-[2px] scroll-mt-24" id={id}>
      <div className="flex w-full flex-col gap-4 p-2">
        {title}

        <div className="border-content relative w-full">
          {toolbar && <div className="flex flex-wrap items-center gap-2 px-4 pt-4">{toolbar}</div>}

          <div className="custom-scrollbar overflow-x-auto pb-4 pt-8 sm:pb-8">
            <div className="mx-auto flex w-fit items-start gap-8 px-4 xl:px-16">
              {isEmpty
                ? (empty ?? <div className="py-4 text-center">No content yet</div>)
                : children}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
