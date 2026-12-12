import { useAtom, useSetAtom } from "jotai"
import { preferencesAtom, updateStatusAtom } from "../state/atoms"
import axios from "axios"
import type { GitHubRelease } from "../state/types"
import { BUILD_COMMAND, TAG_NAME } from "../utils/constants"
import { useToast } from "./useToast"
import { exec } from 'node:child_process';
import { promisify } from "node:util"
import { UserOS } from "../utils/os"
import { updatePreferences } from "../utils/preferences"

export const useUpdate = () => {
  const [preferences, setPreferences] = useAtom(preferencesAtom)
  const setUpdateStatus = useSetAtom(updateStatusAtom)
  const interval = 24 * 60 * 60 * 1000 // 24 hours in ms
  const repo = "https://api.github.com/repos/kartikm7/kratos/releases/latest"
  const { toast } = useToast()

  // checks for an update once a day for now
  async function checkUpdate(forceCheck = false): Promise<boolean> {
    // base condition
    const lastChecked = preferences.version?.lastCheckedTime || 0
    if (!forceCheck && (Date.now() - lastChecked < interval)) {
      console.log("24 hours have not passed")
      return false
    }
    let versionInfo = { lastCheckedTime: lastChecked, lastCheckedVersion: "" }
    try {
      const res = await axios.get(repo)
      const { tag_name } = res.data as GitHubRelease
      if (!tag_name) {
        console.log("Tag name is empty")
        return false
      }
      if (tag_name !== TAG_NAME) {
        setUpdateStatus("available")
      }
      versionInfo.lastCheckedVersion = tag_name
    } catch (e) {
      console.error(`Error logged: ${e}`)
      return false
    } finally {
      versionInfo.lastCheckedTime = Date.now()
      setPreferences(pre => {
        return { ...pre, version: versionInfo }
      })
      updatePreferences("version", versionInfo)
    }
    console.log("Update available")
    return true
  }

  async function update() {
    const execute = promisify(exec)
    try {
      const isWindows = UserOS.toLowerCase().includes("windows");
      const command = isWindows ? BUILD_COMMAND.windows : BUILD_COMMAND.unix
      setUpdateStatus("updating")
      await execute(command)
      setUpdateStatus("idle")
      toast.success("Update has completed successfully!")
    } catch (e) {
      setUpdateStatus("idle")
      console.error(e)
      toast.error("Update failed, dawg! Check the logs for more info")
      return false
    }
    return true
  }
  return { checkUpdate, update }
}