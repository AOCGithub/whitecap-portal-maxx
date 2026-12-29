const paths = {
  Home: "/",
  Hiring: "/hiring",
  "My team": "/team",
  "My assignment": "/assignment",
  Training: "/training",
  Messages: "/messages",
  Resources: "/resources",
  Documents: "/documents",
};
export type Section = keyof typeof paths;
export const href = (section: Section) => paths[section];
export function navigation(employee: boolean): Section[] {
  return employee
    ? ["Home", "My assignment", "Training", "Messages", "Resources"]
    : ["Home", "Hiring", "My team", "Messages", "Documents"];
}
