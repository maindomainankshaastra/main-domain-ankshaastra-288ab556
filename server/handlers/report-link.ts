import { getSupabaseAdmin } from "../lib/supabase-admin.js";

type Req = { method?: string; query?: Record<string, string | string[] | undefined> };
type Res = {
  setHeader: (name: string, value: string) => void;
  status: (n: number) => { json: (o: unknown) => void; end: () => void; send: (body: string) => void };
};

const TABLES = ["perfect_baby_name_reports", "complete_baby_blueprint_reports", "name_correction_reports", "name_check_reports"] as const;

/** Public storage buckets behind the /cs/<file> and /sn/<file> links, with the name the customer's download gets. */
const PUBLIC_STORAGE = "https://iiihikzsewdyhgmpsyaj.supabase.co/storage/v1/object/public";
const FILE_BUCKETS: Record<string, string> = {
  "c-section-reports": "C-Section-Dates",
  "swar-name-reports": "Baby-Names",
};

const one = (v: string | string[] | undefined) => String(Array.isArray(v) ? v[0] : v ?? "").trim();

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Supabase sends "Content-Disposition: attachment" when ?download= is present. iPhone needs this header to save a file. */
function downloadUrl(pdfUrl: string, filename: string): string {
  const url = new URL(pdfUrl);
  url.searchParams.set("download", filename);
  // "+" means a space only to some servers, so send spaces as %20
  url.search = url.search.replace(/\+/g, "%20");
  return url.toString();
}

/** Orange logo, the same artwork the admin console uses. Kept inside the file so the page needs nothing else. */
const LOGO = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAlgAAABtCAMAAABKkO/ZAAAAwFBMVEUAAADFWhz/AACsVQTDWRvDWRvDWRv/fwDDWRvDWRv+VQDDWRvHWRl/fwC+PwD//wB/AADSYB7KZQfOVibNZjC/fwCvVSe/Pz+1SCS+WBrMMwDJTBW4TBO/fz9/PwCZZgDVSSTMMzOZMwD/PwCqVVX/fz+ZZjOqAAD/VVX/qgC0ZhW2bCOZMzP/f38A/wDdZSBVVQB/Pz+/VxvDWSDNeA7/Pz9/AH+fXx+qAFXUfyr/ZjMAAAAAAAAAAAAAAAAAAABR9sW2AAAAQHRSTlMA/AEFM41PAq7SA24UAgQBAv4IDAYECQQHKAULDAQEBQgFBQQDBAUDAwMLCAUCAf8DBEYmBwQCCAMGBQAAAAAAL9a1QQAAKDRJREFUeNrtfQlj46qSLi4kgRaQIsnO3klvp/usd/Z57/3/H/aqQAsgZMu+nZOeTJg5t7sTy4Lio/YqGHuNoeua/02vEtAAAHubA0CIt7q2ywgi9nd/z5sUANfQvFE6NqD7d2C5wKL/1N9zpvFdBX+jdOSCsVq842nebV4muN8WYS/LGllbZozt3+a55mZxBbCXp+T/iCFYstult6xlL679cHa728mEFfoNci1gbU6LQ03rnW2Z0fJyt9tljCv1ssgC8WReVRLventDs4wW1zEO7xyLxkfgOVIk3aNi/cJnugYh6VV9/QZJL76wFBcnK/Yv76CyLMsctV0qXtqoAba3r5IHdV2/PSULErM4Du+ycNCyKmJZKKL4S3uZjCJCIGY3hXpjZAQQWlpk6XdZaDZbMUMQ1LOKl1YPhBEX9Kqbt0Z8aApW7uwJfWdZOGpUO+1u588v7hfXA+1zXr81yxCgsIJ+t0uYeseVcQPY3UY+sm/+DtPJnOrHN0jHW7u41HhL3wcfd1sKeOFwF2eJfVVevT03Yj0ublex63dYMeTbI0ES9sICSkyvyt6eIgKsy8fFda97bKBW6vV9OopVu1FA8ZemfZX/Ta96lSEH1o8G9uvyzmFjX/uk8fxvIkg9v+r7WzSwB2Dl/PU2tfjSM9YmOPDk7l8X4NNuvzhBagby7SpZE7BQp3g1Qa96dp9lBKwsO7DDKxN5JsgLnzTxM9D+5XSKdNIgi9eahGZVlti/Jogs+GfPyqUPwN970q6nV2Wnlaz/aSyNT8AqcX8jC4GX2s75KRBVWbG26qs9KrRlZX+I2vz4IWcM/wx/PP1aCYAa1kfwIEmkwREKXwT9RDi7Xax+jbJ/NPFZrLx4flqYH7TOq/SxWdqBlg0I+h1sHgzM6ih30ZlAuAex9XFFs3R+G3ko8jw+MvxmcggisO7GFeAYttVd5fH5CEXkEiu0XO4nm/e0ZiO/ImwnGVOGerznJ0fhD4E73YheD79xPhE8p3HQj/EP+ruhxHcuOH1w2m1eLZ/XdnDe6hqEdr5rZXbjX+lD9Bez3aKnn7TTq8r11Q1/ouapwL7QXXC4rOBXBdcCISVEoYU3nSP0tH98vWbAP51+wJ+l0MA1/U3rBz4CK+UPA7Vp3OnWAKNoNd8yCk2Hw+5pZOMDEIy/vqM9RS6VsSQty6RMWJlBVjFD/Ms44MV55NPBmXWDE8z+IiaNR69pwleVWx5sLnPGII+4xJlxYUTL2bVsBNY/awZcGlxTLEmapMyzWwQ3TgPZF3FUXaZnjwpFygXPofQVf7Js+NdgFe7k8YcyBsn5M8wYZVUmwavyLQ/yYpriWS/UrDv/sRLmWZ71tvmh1cUl7JczVlL2TSEuWHgHewQW4IRYItNMlvgv1gCFaK92Z46rlLUfL3tu309+8K0jYTw/+1X41EdyuZ/74FVeNX+cPUXzHG97ef48USGpzp/ljp9+6Er2j+esJGO/X7anB4ISJFKgOJQlAuvWiEIu5O6CbfuqHi96rtCTtrlxyO6Cjd7JChWOSUycMVJWfDx3ilbM3lwyz7y6cJblFqh0Z6wk7zjfX7SnpK8bjoUMKysHUSj2l6xLwjd90XZz1DsP+bmHelKSznpK8288v4RQveoueu5wyTxL9thdsp3X+QbQct7nZ8yEX7an0GY1VLj+pE+q5JE8WWQWciUv2bZ2dhic9Zw4+4TmFVzCCjpxGcuSwNvLmEgrLgFkJy6a5ZaHiIuewXwr1V12hK27wRgU/8qybPB4q4s4+D3cXfTcM/Rcy3MP9WWy6VEUcBH4O60ukgk3FwLysu3cMMWkac9ghzgTqC6R5rZOVLVaNCwppywLfiEHf7psu/vD2Yj8d3aZTCv0ZbwOPl+mLgleXQDIWyYuetuGhyQ7ayWJ4289a09VT0FCHF2WdZMHS/Hqom3T9SXbfct+0eciOeWXsQKOQu0iQglx2WG7SH+Xh+fLZrlJf6/OWIl84Pwi9RJQxaIoNP7H1I0Tb0pMaHoxxt0sI7+qoBH03LTjZXZsTM9xckF2+LfxbKfJqZElPbTrv12dJGegCu68SkZnFswQXweAvGfldWMKTux3FOJYeWwEQYzQFePry1t/UDyYP0bcRGdEBhqfZ32K2ByxUJ2NBVxAA6xAiqGJ6wYdV73vfLYoo55aUtLuxznzzR7e8zzvNii1/rt2dZINU9DAmZ73U/5weeSrKBq08ti4L13UdX0kjJGskpdv8bwPuyQ3ElushunbY9/QjBjy1w9Ct4V2A2BF2xXOolD22vjW8FuNn6YQNOM3YtL2Ev40xJc+624/ZVT0FD7Tc/ivbmix/ew+K8WDG4UiMkDnzkXfib+g1n64UlcDBfg0SVH5n9AgFDBoK5G6sUK7Dt1POqb4vTVByDGqub+mllr8Lnij6FoPWLwLPlAoXJn+rJ2gGr2oewZn+w/qWfiz1LoBpbT2NkDf9BZzOpuW1/rL46DwiQcxxQrFjT8dmgewmjW4sglYgrsvMe+oph/d4clgxWc+P0+faqvCYTIoXFsHCuPCKXjMhX8eAX/mR7pNeO42m6IFJZJU+SkGlAMA1ENnBtaYV2ViZlVW4si4jXh7QXHzNz0dIrckTilWlWnJ2a9M1eMD+C415jmMX0TNe4wMS6YJJCZ1wQl61TVQaFhph2PxgRtpRSmPNMcswcVxzmqYHzQvq700gGJY1CRVK8qcXHA2oMU4GQmKG+yXEymzluKYbt4A/R9S16OtoodoeZ1zuCGI65lZzv7mdCr+ddIRmMkzaByO9Wl6C5GwlGln023mJAYFDs+2AdDEwUJFGBom4yzCPrGeWgdfNO1zUnrmTZ6ioGmbWEi59YCF9OG0AdPTMrtnAoHaQMj+5SLpneMJymgBOYKkORYd18DGV8j0VFVG4QELVUNFJdHJHGQjW7mvV6Uf9W5TtKjU02tldo12T7MaBG/gkUh5k/iP5bQzN+pYaF0U7BBZnornY83AEqezKrMpaQta1plHkdg8WilFHGYNC4dzS6uKfvlNw7xv6VyfAhZoSvXyKZnFMhQiwIIDGxNccLGfj8xcqy6N2sobgIUwp6QhGZqd12vA4h/xF7jRS2tJZmyt5orAiOrAnwGqBmg94CE9sjxeR7wWPxRYRmQkM7Gj5ei6XcVCwmp9TuIE7Uybrbliykh2egAs6Nm+zCPegmIDsPZsMl7MMVqf6L5OdxcDawkri/5DdF9I57vJ0nwtIrnyUmFU1HLlsZwyDte3QdzL3QsDi91Z2TASG6JYqNaxcHNm3m+S5sfcHAsyesDa89ieWfrrE8ACSipw3i1bZMP1WjputrsQWAX8J+vSuMenZ9FGcKvwGPZkCRFjiN1nx3ylpUIdrlmzzMrdCwNL+CSUrVDnYqFim6UhVCHby6VMU0cGyCpMZpuL9nDleHzLNTfxX/o4sHSIlpTULFjJqZPuFPN8DENu4FjCg28QtXY09mGgYhWsJCeSSPexUM4DiHaBRnrMJWWq1lsPOf7qeXk/DFiUeVAE2E19kSIUXzCrEAt5VW9rUAw+xfMU7aVqIO6siodKmwssEWdX9sG+PgostQwHUuUDxGf625QkSFP8zI3Rkm3gWIo9lUe81EXQYBAg9UiLJOHGkaKT1GElwYbOnTomUibJvYXBLH9K2zs0xrCSWZfB5fUV6jn5DwNWwYSuIV2s3fn2RjAvFmMWbkskunmLZbWtQSU48ThZ3t4PjknVEKsvdxHfwIJj+eTM8yBMcgRYgvE0Etu8Xpnp+E55g8ax7fTRDis/xbGkP8U8iPU1a0IJTcdqdCEo+MLmYyi/hC92MgXzNOP2OcEFlU1U6SogF8BKSd8qBm9dt6YWnAksrjQ7xIjtIEvUM51kORyKHnABjkduc2H5SEVZGh82VTI0tm82n50lYc2nA6zK4QX4Ha1+9uQBeRDWgLX3N3ymFBwHVsmeqRwFhDGL1WrV2wQshynjllf7wuP4ZagJwuAkQwub9pVqM6yTh+N+J04qkP9UPYb1ZUaggj231cHAamel6UlgZUAdvaAWXB0p/zpXFLasihLblegjz80HLDxybvcCCuViYVOPRFC4X0ju3/H433R7qtcYdVnROHxJrABLOmZ4N1RNzOcTZ34tVjlWXO9ZVcf5BKziZFjKBZbDoMpqqOz44FhHVbg3iJArXA7J6q5r+0et1PiJOasvXXBxkwRpN6Xr7lt910+knAGZ92uSflxeBvp01O1sjrVKbMcKATjkV7uUvLlPuPC24zBG1ZSadjzbyLJQfSZyO/q5KMRoe67UfAJbZkagKUoxGSosc4RoztkKsBS7nfc23x3hICEx5ZctlkkkmULinj9z8u0/uVmTC0oB3Bp4zD+GsTXBJyin3BS1qBBSZXbv8dBf74THBInFrxSJTsXN6YbOROcCS7luBp/Ye28OWXnLmKNzqlaMHHVmCRtrrwvbM+QhseGYxITjDB3FdmDRnl1/aHiNIEd5OuchJ+zXFY6VzRK04q52WNcnlKyM6UuAVTJ2p4WJbNXcSUFK2d3CV0kRVnafZCb8k91OJLmepi0DgFDgGwwYocoGUh5MelIILHVCFm5o8cSdIPQmjjWf9Kx3ic39a3kGulYDFjKLBRtwPhdYXCO/4uVsUuZG3QLD/1eB1S6coagBw+ARAkf99UHgAGuS2SRB60l8HvGUTDofCq8e9mcCK0+8ujzUIee8uBDJDaok3PWPoq6As2xBzXrnEli1EpXvtEZSIgMQGoQLrHpN2x1JcFPzE6bXmcDyiQ2TzSRD9gkPZMP6WADi04702gwsEUZjBv3zk+YbgZVnQdmmU3JRsk9RYI1dZ8p7MhhAw2NqjxD7BVYor65H17u8ZxU/D1gI/aDJwVc5i2sImfifC0enUZ4ejgCrpsBWkkYCIeRDPgmsWqhWjmCBEw3LzwTWtE8HBi3wFr6ng4PS555CR7GAW8TPFoXIY7I8Hn9gG4ElKb/G9V5DM6VbkMcTYsCaQpGMVFwB/L+IrMiLeOTONCWEUKAL/pucjtoTnAEsWk0LoYY+JSUHGFlzzaEu2q0CizXX7CHqLkP6aHEMWArXrEhmjoZbWp3oCnQJsPKyY+pTQypmochKXURGgK1joT0PWMij+7UcVlwd3wKsVDPdeD5GcLxjqecR9IFFE34qavp8A1RmieLq47Lme3y1aAWMEpME2/G+ri6w8NOiWXxrGnemwHpGNL11FVgfWXUk3roGrDlJ8MFxCZDKeqw//QXAwu1kQjQ2z2VPxK7YhwBXxRoWUJCIc4AFBe/lsYjYOrDyWYmCYuHCmJV7H1h+8VjCKjFtT12YmscwkqZqSnahJGqawU2hU0fEFMX6tTwOsNKHCC0cYHmikHfHMu3LVeV9PWpkOOx9VHkX/DOwjpLGq95Ams/ZiZQv1vwoYBFSte+yCl21LW/X8+TzLJLwdARYJwocstNWIeUHiAiw4sq7DyxE7lzcISgVa8FX2Ac+qju5cbB8nbl1ajxGp4GVmrSeVfOejiNbegnX+HiUY5HZcrQ2Jc+iwMIz2Q5KDS6vIPme5Y5OB1/FDwEWwrTngY871BEf4SgWynOA5UUlcWVJcovMIZKLsw4sLvQCDI2jvCdHgEXn4COfFLOGCx7qV8Dd5eYlqeAPk34pqfpoxYDSfhB66bwoZCwWq2q34obCZVRSUC5D/gGw+Jc0ICU9ly5J6QFLeZVjMuupTd7Mac3y1GZgwapVSAaSR9oGwpilX0A7LqBcJqRtAJaAdhc4pVkYgD4FLJOIGG7a3TTJwK29qKPO2Id6oIhxMImjy726yhOObGs2XUgjJfTBUWAt3V7K8Sy5SgNapKknP8bxEKaT+KLQrb7Os5lYfJEy5wHLb2lxhW8UPXNMS5N4KvgmYGlT1gFRPxbvAw7VhN/ZuBw35UewUG5xs6WuWsoLoXBwwzN9u/kYsCIn6tERQx8EHAEWTrPVR64v9B5ARlBmXU2ujW62ikkifl+yzSDnPfxej6mqOQPU8ciXE0ls2M63xD3Pe9O0joeXtCNlSWmwJX1gucq7W7EsaXnaxHGS0sug1lycAhZ5OniYyyN3mz3KjsOYsICGql04LFK0TgML2I3jIO/mSYEhpAut84ClXBXM2/JI5wecZwHrU3TOUcmHbDVG3lHuZtiTD+8cYEE9/1q6v3aUToK807GRMmcO5QqwHJiSx6Rx1E197edBusCqHRjnWTvEQdD8peJi6Z6cu1PAIse97Jmv7m8GFjKwysFCq2abCp5wSrfpGcByE4jKsdZlpLv4Q7tOjfOANcuF8DamWEuRtFrXP4UX0vvzpmoLI3gtL0hc2vOzOBZ3sT/xVATtZO7mN1RJNnsFQFzj0XOiIT6w0nmaz37Avuh7NxXSBZbr2EjYV922XNRsSJtxTs6CRGIBLA6ZCYcVa/lYx4HlNEBIWevc2w2AjLd1sXAaWI6AT4DbgqTZEwW4dzy/EFjlyiRUrKcFHrQP6pT1Y3JL3SRiU0syLRfNgGtPxkBxTMdytcDn2f1MbeochgUeSawAFbOQVw65rqcCMa6WFRPFXyyLA8tJeeuagfL2D83ZZ1c6fXfbdKrpzhMLLDpo5tbVg2dYb+4bDa2LhTZ0odf8et7x08CaHesy7ovr1/1Y/AiwZst70bt/BpZrL6G938arZRxgZctmn8LNf8VTKbYDizsl2Tzqa4iHgg8Oq3CANe0zZTjFOO/c6mgFWEm9oCN3l5ewIFqcusASd8AHUoKjj21vSD7PJH+ORsn1dj+WcIBFLTgjnyhOO0gjwOKrDMsBVuYm+eGB7E9xrFjqZf3sk347sOb8qNZ19c/AyuMZ0gWPA+tEtpLj5YqLwkVYaQgJz6qbb3zzsaGOBVbdzRFsx0GxGVj13A5FqiZWpDZjYQvHmtm6FtHw9OrM+PoNEy7Dao7kvLt+3vw2rgU4ToEMIp/gnjDZbwbW/Fjm3QXvJOTFdppB5yRCucC6Pw6sfTyk46iQSSyp78N89kNP836YiAWW0zPOLX3ZzrEKZ11PEekhxHaO5dVp/+JFyxpVC+3m64Uzm5XVBbBE72za19VK6Czw+mesjd2NqWB2Y/ZsUSctWu4oYR7Hul4FFjUTmO70uXdFEPw6A8uP0FIFvCCDdO7g4oVmvHUF8pps9tnrWcVFKE0y3M+/dCvKFZ0ZhA3GparlhevtuyrZlBqx2SoE18z8wzcth04D5e4MUThRUXiOEoB/7f1iwRBY/Tqw9hPDkkx/UWtuqZJKRUsPWV1kwteuLOy+fFmuwcnX0/6Tq8CqXYb10afh95kV936suL9jrnXnAcs98AdPGRQHUoWdpIHAQeqI3vbDIuzgWZv+KmorflNTp+g5zS8AVu2w6nvN/YWTkej4njb4sWrnzXNSCSitQw9pCKxPq8ACV8M6hKhTlE0+/LLnfp1bGb00wEtC+NgvCO9q75Vv56wBS4iJYUnBr8Hn4nOQWc+551DoOvCQBhzLMZNvnJR8NKcC37UHrLrhsznJ9kUgUoTnjgi1EYuF7MB9Z3bJHuuBH253kIJ7O8/vjYMFHmJhg+fdUVWNs5VzwW24lgd+/BBYk7W+0HFhbhSIwn6hf6lkSi9uP7R+IkHJIjlwWlSOS4G0KuMSHp3Cbk2ExymGnKMYsPhhAjSyJVdTrXH597NworeZq01M8D/I4fP8WI5aQfX3REhuIxiLkmo/Ndkp+zEBJGd5hNeZPLJQzcJozxY57C6KZqNyA7AKNxLBGpyH4DZx5yHAwpYgtJgjvHOosEuWTQtCYNXjWZLrdlx0AmJ0VJhvhCefifdhNh7yig8OU0r9OruwikuENWoyOhEBXb6SU+V7zpKpX2v1bwuS+M86oTYnVPgcaa7hhXTAC4amiceyvNOdsT48pc1jrCrfic5OyNpy95wTJC2nBdxEsLAlH8sp8DJF0Dj8OH5ZxoEFTWcnnXdrzlHkIBD1h9jttt/Ie791A4+A0fuIzRuo+CLjQFL1Xwhi+6oQWNdO2YI4FkCl5AZDEjfEL4ftDkDpZttYUpZ+ZsBYte8DCyj+kfvZFB3nixyTlPFlEgnK2TKSMaYd0tn93QIsFNt5uACPwukwz00ZpP2x7DQje5I8Cize9MbSWbhAJ3XTt/4di8wGXu03QtH5yFr0cWka/B5+slMr1WAsc7nYf8gIsCajJZrLhELs2NvSm6G9SAAsON6Jl+RcFglCm85CtyebLssWvi26vSkOy+QxeTPnPkIzHONNt2Xqo1igZpGJ3Aws9Xjk29KK7Q8uDHxB0zMur/KHBbDKwfEYzxwmZFEmwLDb0Dwxt2Nvbm7D8V+EAjOei+2Qs0OMgFoqDjj7PLQvppKZaLk7ntzVDF0Kd8PghgmBBYcjkyw71l7bQspFzrvQaGweX176uwC1uHlNGH7n7x8u9npu3crFV+Nx3AQsztdzq00wtrdHamMxhWJFtALAdHATJveyjHvYvum6zRf1l2qwuDL2y+oKoJNXc+M1v/ibkBUJEi3MCb9M4JHFQ0KK9WUZujpBWNs0hbhKu1ZfYoqjFbO9a66W+tn1Cmel9ERyf7aGx0dC7vSdR6C1KIJyp1p4qRN5xHbE40/X62zCwv+NT4OwwE05Skl+sm3lXx8ivaBy037AGIhgOg3FgNXUqKwsKtPYZ9oVJPt+vcL/mhXSkU+CHeQRQ2FQYdjHlc5NlOsHa4UVOLlqIZILgVC+otZezZrreNnnCk/ao81WheYOd2sBLKCjtCj/yk2pviUlTqTMY1F7QvhaZy3K9dN8rdayQQbaT9uXtstNb9mNdHymJ5C1LP/KpUk2NAsXd3iktgILrgsyKQcFlRpBlaapRTF0F2xEy24jzd+Q8dTIPEMzrimIs8uEiSPdPQW7T6amtzX0breHeMsr8Y2m0y5yfanJh0mEK1YN37DTmblBuMvSkq0+1Gjh9qYlmlDXGbEX1iQWT0wnwddSoVLfmt5ag9I+kfKpsI1tG0rNqqI7So0s3cbC3vKeCljJhQTKAm7MO2mOFMsMP6hwP5KN7dLguqX+mB4WjNtDmPcL0J25Po5tG4B0MjY1Dl7VFh5qAjGs8GHThji6VifRJM5ETJNh599aMS+rEGIPgXHtfKLqb+pmJlO6NrayysGRtapI6z3LNI4krgIYV2xfVcltVR0snytgXjiPMQ/K+jCLp8fQdC2sMVA7PQP5ERclfeb+dlheapb3wIbSfjju3JwMj8gl0OdcKI5n7oNdQJXgf8XgEXTTWthZA8SMdCGWqD+vWS5wcXoFq8HkbD3vD5ZJGEpfdPMs8JNzdMJclFILi7DF6cULviTlMUm0XF6x6QpjoF7r622Pzruc1/2iyALOv+KYcgXVhRcE/5MDGvVlRFZJibFHJtnQFdkCrSReFHccXnTChiTqAlJe9pixmT/zgmBiLjfngr3OMAuvXwcMP3LQeRuiRKhnFqcbe0FNleJCsDc2bFt+MwS81jF/Y4MbZKXb1Mz/BQR/x9SPIqRAiyOtmneCvo8fDCyybs66+uB9vI8tehYTnS7eCfE+3sf7eB/v4328j/fxPt7H+3gf7+N9vI/38T5+wKi5psIgQaPxfqNqL3KnKIXHD2NSP20c9TI8O9w7UND3svA+KDDNqsd/DgXx+GOhg66aYC5Zx6/gYUweGvpmavR9OmhNOTFFYZIXTM+d/bL7AGUSFLFAJT5ViDERDUQRtnk0RWFU4QVwOpulbtwPiceo67iOdpIEcyknuJlJTPj5GMreSG/K2+qfDGR+g0bwo3yca/did3c8tstGaMC0TRlUwi9HCULsYzOIb2IJTv+DC9ya7bnmoE4uiw3JIU0TvSVp7O7P98s5fGNTkpH7v8Pbx79oDXAqgN5QIMK7DjxGSxDRFhOCTdeEDAckSPSByMF+1XFIbNNTHInf4rENuqUXLGm9flbsNjMdU6tlultjqo47+i3320YTd6BnlA8f2pcqSX7z8KAT25GV5uflafKGmvYOrz4V5OaC5mF4HqW1cZx08AGcL37itlrepg74m+z2DoaX/lvy7HIDBdUwPWB8w152WTVnm+FThxiweCybnSPt/YZ3orv1W1vczcRK2lfPEvFKnHL3rmhqe9GB10g8ka2bITgXfMvl7aTN1OhSlpz96ZJkT8ml04Wahd2Roa1H4rUMdvthu4nziHHn1aeSFvlBpUNlGAqUVoaZhw1lXk/lJsHJL/Zylx8MfzCNYrzahv3cKihjJzmWaIT02zBEbn0nKkf6LWlWen26UGyXJWvdE1D5d8v9VMDizs0GeAZxM36t7Y2RoKB4zvPalY7A3B4jT56epdhNadsG26IUp3M+2FsAf6OvotazpSFjY8rLpfIExRqwWOG8ujyp2zSsz02PEspPToMmDX59acoXR0ReDaWWCKwrv7PF3IPqaleqU6mhgghGbQWtLotfFrk3jOqNMv+uUbvgkjqJNvPHEr/RQB0AS/wMwEoHYZhw4P62ZuxuaEdB/T6u6J4MD1hXu4x6n5uluAUyljGYm7nH0mVeO7JPDrfNizsk2C1M/MArlzMzyIf25JnHPU2PG5Le6W71+m4P5gTlBAqTISZ/cyEwpFCPN3DLLhBpAbBuF8AyJcb5hlK/elj3INNk7EI6xW5NYxO+AFaG05jyT4X4Lb/yjpoBlhz1hpb99TMAq3RVRH9bKz4cHlNsLAsXWAoJnZu1JcQFHh3F0ZZSlEZbSIKaSLANYCQVBf0fcRgKEk1HPr+In2ZwJaPaqXBefZWevnnWLFN2thVy4tbk2U4L5koM1pqy1aB5Kpg3DZc9xjiWeTTJd7I5MY3a9gLK2EGvAsvywKUkK2zO5OMkg8vlKSRK/Dx2oAGW6DSa+nyoCZpEYW5aVCnjkzB9AHxg1WZ3Rbu/Q/btNamxdeLUznyvhw5fM3OmJN3/JnUKCjDyzzxqGEfpXUVqgJWjMUoWtFYsBFbFu98P9OrqpDC0TdtK9mBYRiccKUnilvq/fyYnRBJpojkBS1lgiRBYvOvucfYnp1EPTeoydlOPwKpDW+E+D2/WcFSWcWpimKgOgCXFf/TkhdGC/xzA4vyp7QOXwaDh2NnXtgcvikIVcKwHMgBV6QELVRk5N8UW/4+lQVcF00aLcpbtAc3YZ2EKx4OeewhtRM3TB66d/uzzqyt2LfDVa81FA48DrSYr7R1TEM5kuHvcNGHKW6+zshWF9ZqORT/hvKPW2adEMoxKKTEkZXWsAFhDmcDy+m97VPMeBYhAsnX5LsaxJG+RQ+hC/PpzWIVl3K1o2t2idKqn1pq+jjUAC3Cnyiv3JhQrNief5p5XQa8R9QX5X0636BiNUwIM6fH/yRccK+qYMa/uWNPc2VefBFYzNqTJO+H4xwDoxoVqdNLyPjT8tgFLtbUBFmwQhbkpm2+jwGqoW2SeRmrHh14hdFdkw4ZmRxFgTW6QV/djWeWjNCPxu6YMfa+I1cDQKy3CsVAJ4x+txjMBq7VijU/OQ7tdjiNB20/cDBViCRrh5iO/+MacEVNmZIzXC47Fte5IFLangQVjX8KEGJbTUzkxF/0OvrT6F3vOjgCrWwKLt7wKlYHoHAhYeSWHdqiSjpYPrN6ojL9TCyeIAgvBtGefpr8HwNrlI7Fe3/NuZfcVDlL9OIsY+2jGmA5TVscKgWV8fFaxbGbYpK6vCO4WXUi4VdVrYlxGTrJ/p84+fnWUBRZODP8/98vqzav76dWnGT9+scFuyb66QSBjRpSjLUymb+LTYQuwBhtCnuISVhRWdF6JycqlxCss4cz/fFgCKzf66B+N+YYYsMxOErHqn0PHMtc550HXKSOIUlpO1VpdMb/yORZ4Nn89uZRt32xHW/8EIbCEufQpo9bmaZ2TbCiXXa9cP5ZUdcMCd0M5uRvEtqWWix7ZvQ8s/MttCKz6lB9rnsYmd0Nl2hTJQ8QqtIb4M5jDcufh1ACLXpOCaQAvs4CiFlj5eNf6959DxzItHvhvi21FoU03DVuRVEXcDaN3kFj01LXdCrq5i7vofaCZXhRWBpmzSZgS5NoIu+qSMM6rqus6XomahcCaW4RvXGoa7r69GmwCUgPXsBCFAbCquIN05Q7FGLBsu0d5s9SxhD1e8MGoBb8uOFZWmeUSK6iiwJK4kR3nlXr9krtjyjsBy8RZ6KRIoIn/GgUWhUL6WcDA4HT5PsXqDEBcIopvim4kznK60QNNnLxcNN8eRGE+RXDjV0OZe9HPARb3RSq9YmrjwAchvgIsWAcWtbHSahvH6o0AkBE/VmWCWs9g8HXgIbBKAl6e5MPfFsCalHf+kyjvJXRCcQFN4xnaBKypc2Fi/tn4fVyR5hQMvmfsk3K8DaK2FOpNEL7+jaggvRwEQB00G68yGnZnIdEatEtRiVN0U2AQ4jW+yoyOrdT7XlwMLPvD0lxcDaBuzJZXHhVqOV5OouMcy0yDLIlT/QGsVVjRZTQDUXnQp9moJTLPjTLl3a1g9imD4b5v1O3jwAK67qUpFvdwvxqw2kY1itKb6pBjDRcLIFProsAyXEb5B48bWSgr1h2qvredMJfN14wChXt2N7gyHhftX4y74fP3IfNq6SBl1gnVb+NYZlKJn2lhgz3000+63/emE2HpAbwYHBC6by13Y7BU3mm1+vpUl5wRWDDZeH4Q2rLhK2NJhQSzwGJDc8WKsSwOrDtKq6s5/CTAGokFC44FhVmLpHaVUWBVatkPCIQgB/J4T25mPPjXMV3a6Dd8iHTsY8I4H4mnmgWw1N6mKvyycallpGl/bcRLZt+dGFeAx1uNz1SanJ29sV+/shBYyOwN2+s3A2u8Kafy78JIJoeB0T38iKZBUjc44J9XgOXM7KcA1r1Jg3yoOCyAVRsaJOxAbvAIsB5iPdVg6EdOnbZNv0RZLYIMGqy8LKxKhqwrxrHIJiXTom01LDlWP2glG63CLM+Xn9Wmq6Ush2B6aNxxRa/Iy8wuxL82ZeBYmg9L2QwssDceVIurN0d1N3D8jcAq0OBG+OiCxZV3zmkrq+71ZeHgbrBDug47s63SmOCpubuEG017E7BY0JE6jfgOFUUYpaLcGdsat4DFteRmT4eRsH+ZX1BYlyxvB36iNrRyqdl9knULYMHQjHtSwoO8Qe52Mc78FuFDEJp31i13YhJCT8Aa7pFxgWUvYkgoZssrMDLeofUHiyS9Z51MmuKP4Z8Ld8NELP4zAOvKjn94/X+H4BPaMpqCM+afeeECC63Cf+xWvN7IoKamqnTBc8QVTN6xzOSqETwi571gvXGP2uGez1rTq+kmErqY7Cqt+JYjCiyWsku5wmMX2ry8wbcu7jcbzwgupAm8S+k/CFi1mYY8odqA8VeMBKMEEBdYFSuvrlLrZBBoghMrbBx2lhEJNLJ1PE/NR/pwxm4CUTgRKwn8q3//qCEp5+FfkPZ7mWYms1PZpF78pxeEqlmWln0cWKA43fZO8YWkYDF7qbmGb6XlZDXrStyxZqljlek0t8TBNLXXTksUnrqAHj9TMaE2LBaUWPa0A9MJkvqglred6VcOixNgf40q4w146TsCMno5F9+FwGl0x1kWvhw/PgELeOq48dHuzKiZrRjPe5om/iXmNAFe14BP0jVv+Hsvywlah1h8Ez1edPhlMR4CTGInNDAkgtsDv9FBgkq/2k/8JcaXFWWzWdIAypdYS+amWZupMUO5+oBYadj2dq8QmT/wWh3GZbfXsUKGcf7QNQHPE6Ox0my4gQRswtZ0Dzp4VoclhR4/GpIChv0BikA0psTDFwMQ3Nfyg8b/Bxrky4pw0ghPAAAAAElFTkSuQmCC";

function page(title: string, body: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta property="og:title" content="Your Ankshaastra Report">
<meta property="og:description" content="Tap to download your report (PDF).">
<title>${title}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; min-height: 100dvh; display: flex; align-items: center; justify-content: center;
    padding: 20px; background: #2b1a12; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  .card { width: 100%; max-width: 360px; background: #fffaf2; color: #2b1a12; border-radius: 18px; padding: 28px 22px; text-align: center; }
  .card img { display: block; width: 100%; max-width: 280px; height: auto; margin: 0 auto; }
  h1 { font-size: 20px; margin: 14px 0 8px; }
  p { font-size: 14px; line-height: 1.5; margin: 0 0 16px; color: #6b5548; overflow-wrap: anywhere; }
  .btn { display: block; padding: 14px; border-radius: 12px; font-size: 16px; font-weight: 600; text-decoration: none; margin-top: 10px; }
  .main { background: #b4570f; color: #fff; }
</style>
</head>
<body><main class="card"><img src="${LOGO}" alt="Ankshaastra">${body}</main></body>
</html>`;
}

function sendPage(res: Res, status: number, html: string) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  return res.status(status).send(html);
}

/**
 * iPhone / iPad only: in-app browsers often ignore a download, and Safari saves it silently into the Files app.
 * So the button becomes "Open Report" (shows the PDF), and where the phone supports it a second button opens
 * the share sheet with the PDF file ("Save to Files"). Android and desktop keep the normal download button.
 */
function iosScript(pdfUrl: string, filename: string): string {
  const data = JSON.stringify({ url: pdfUrl, name: filename }).replace(/</g, "\\u003c");
  return `<p id="help" hidden></p>
<script>
(function (d) {
  var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (!ios) return;
  var open = document.getElementById("download");
  var help = document.getElementById("help");
  open.href = d.url;
  open.textContent = "Open Report";
  document.querySelector("h1").textContent = "Save Your Report";
  help.hidden = false;
  help.style.marginTop = "14px";
  help.textContent = "After the report opens, tap the Share icon and choose Save to Files. If it does not open, open this link in Safari.";
  if (!navigator.canShare || !window.File) return;
  if (!navigator.canShare({ files: [new File(["x"], d.name, { type: "application/pdf" })] })) return;
  // Both buttons show at once. Save stays faded until the file has arrived.
  var files;
  var save = document.createElement("a");
  save.className = "btn main";
  save.href = "#";
  save.textContent = "Preparing Save\u2026";
  save.style.opacity = "0.6";
  save.onclick = function (e) {
    e.preventDefault();
    if (files) navigator.share({ files: files }).catch(function () {});
  };
  var openHelp = help.textContent;
  open.parentNode.insertBefore(save, help);
  help.textContent = "Tap Save Report, then choose Save to Files. You will find it in the Files app.";
  // The file is fetched before the tap: iPhone only opens the share sheet straight from a tap.
  fetch(d.url).then(function (r) {
    if (!r.ok) throw new Error("fetch failed");
    return r.blob();
  }).then(function (blob) {
    files = [new File([blob], d.name, { type: "application/pdf" })];
    save.textContent = "Save Report";
    save.style.opacity = "";
  }).catch(function () {
    save.parentNode.removeChild(save);
    help.textContent = openHelp;
  });
})(${data});
</script>`;
}

/** The page the customer sees. The file downloads only when the button is tapped. */
function sendDownloadPage(res: Res, pdfUrl: string, filename: string) {
  const save = escapeHtml(downloadUrl(pdfUrl, filename));
  return sendPage(res, 200, page("Download your report", `
<h1>Your report is ready</h1>
<p>${escapeHtml(filename)}</p>
<a class="btn main" id="download" href="${save}">Download Report</a>
${iosScript(pdfUrl, filename)}`));
}

function sendMissingPage(res: Res, status: number) {
  return sendPage(res, status, page("Report not available", `
<h1>Report not available</h1>
<p>This report is not ready or the link has expired. Please message us and we will send it again.</p>
<a class="btn main" href="https://wa.me/919667305577">Message us on WhatsApp</a>`));
}

/**
 * GET /r/<report id>                 (rewritten to /api/index?route=r&id=<report id> in vercel.json)
 * GET /cs/<file>.pdf, /sn/<file>.pdf (rewritten to /api/index?route=r&bucket=<bucket>&file=<file>)
 * Public download page for the customer's report PDF. No login, cookies or browser storage are used.
 * pdf_url is read fresh each time, so a regenerated PDF is picked up automatically.
 */
export default async function handler(req: Req, res: Res) {
  if (req.method !== "GET" && req.method !== "HEAD") return res.status(405).end();

  const bucket = one(req.query?.bucket);
  if (bucket) {
    const file = one(req.query?.file);
    if (!Object.prototype.hasOwnProperty.call(FILE_BUCKETS, bucket) || !/^[A-Za-z0-9 ._-]{1,120}\.pdf$/i.test(file)) {
      return sendMissingPage(res, 400);
    }
    const pdfUrl = `${PUBLIC_STORAGE}/${bucket}/${encodeURIComponent(file)}`;
    try {
      const head = await fetch(pdfUrl, { method: "HEAD" });
      if (head.status === 400 || head.status === 404) return sendMissingPage(res, 404);
    } catch {
      // the check itself failed: still show the page, the phone fetches the file directly
    }
    return sendDownloadPage(res, pdfUrl, `${FILE_BUCKETS[bucket]}_${file}`);
  }

  const id = one(req.query?.id);
  if (!/^[A-Za-z0-9-]{6,60}$/.test(id)) return sendMissingPage(res, 400);

  try {
    const supabase = getSupabaseAdmin();
    for (const table of TABLES) {
      const { data } = await supabase.from(table).select("pdf_url").eq("report_id", id).maybeSingle();
      const url = (data as { pdf_url?: string | null } | null)?.pdf_url;
      if (url && /^https:\/\//i.test(url)) {
        const last = new URL(url).pathname.split("/").pop() || `${id}.pdf`;
        let filename = last;
        try { filename = decodeURIComponent(last); } catch { /* keep as is */ }
        return sendDownloadPage(res, url, filename);
      }
    }
    return sendMissingPage(res, 404);
  } catch (e) {
    console.error("report-link", e);
    return sendPage(res, 500, page("Please try again", `<h1>Could not open the report</h1><p>Please try again in a minute.</p>`));
  }
}
