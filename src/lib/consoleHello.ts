import { consoleHello as copy, identity, links } from "@/content"

declare global {
  interface Window {
    /** Opens let's talk from the browser console. Set while the page is up (see App). */
    hire?: () => string
  }
}

/*
  Every line gets its own dark plate, so the Vice colors read the same whether the console is light
  or dark. Console styling takes a font, so it stays in the site's own instead of the console's code font.
*/
const FONT = 'font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; background: #262626; line-height: 1.5;'
const LINE = `${FONT} font-size: 13.5px; color: #c8c8c8;`
const whole = (css: string, padding = "5px 12px") => `${css} padding: ${padding}; border-radius: 6px;`

/** A hello for anyone who opens the console: who this is, where the code lives, and a shortcut to let's talk. */
export function consoleHello() {
  const [before, command, after] = copy.hire
  console.log(
    `%c${identity.name}`,
    whole(`${FONT} font-size: 30px; font-weight: 700; letter-spacing: -0.035em; color: #ff87d7;`, "8px 14px"),
  )
  console.log(`%c${copy.greeting}`, whole(`${FONT} font-size: 14px; font-weight: 500; color: #afafd7;`))
  console.log(`%c${copy.stack}`, whole(LINE))
  console.log(`%c${copy.code} ${links.github}`, whole(LINE))
  console.log(
    `%c${before}%c${command}%c${after}`,
    `${LINE} padding: 5px 0 5px 12px; border-radius: 6px 0 0 6px;`,
    `${LINE} padding: 5px 0; font-weight: 600; color: #afffd7;`,
    `${LINE} padding: 5px 12px 5px 0; border-radius: 0 6px 6px 0;`,
  )
}
