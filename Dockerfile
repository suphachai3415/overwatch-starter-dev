# 1. ใช้ Base Image node:18-alpine เพื่อความเบาและรวดเร็ว
FROM node:18-alpine

# 2. กำหนด Working Directory ภายใน Container
WORKDIR /app

# 3. Copy ไฟล์ package.json และ package-lock.json (ถ้ามี)
COPY package*.json ./

# 4. รัน npm install เพื่อติดตั้ง dependencies (รวม dev เพื่อ build)
RUN npm install

# 5. Copy โค้ดทั้งหมดจากเครื่องเราเข้าไปยัง Container
COPY . .

# 6. รันคำสั่ง Build เพื่อเปลี่ยน TS เป็น JS ที่รันได้จริง
RUN npm run build

# 7. เปิดพอร์ต 3000 สำหรับแอปพลิเคชัน NestJS
EXPOSE 3000

# 8. คำสั่งสำหรับรันแอปใน Production Mode
CMD ["npm", "run", "start:prod"]
