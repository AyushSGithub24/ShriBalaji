import jwt from "jsonwebtoken";
export function generateAccessToken(user: {
  id: string | number;
  name: string;
  googleEmail?: string;
}) {
  return jwt.sign(
    { userId: user.id, userName: user.name, googleEmail: user.googleEmail },
    process.env.JWT_SECRET!,
    { expiresIn: "1d" }, // Access token expires in 1 day
  );
}
