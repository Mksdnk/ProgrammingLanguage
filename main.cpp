#include "lexer/lexer.h"

#include <exception>
#include <fstream>
#include <iostream>
#include <iterator>
#include <string>

int main(int argc, char* argv[]) {
    if (argc > 2) {
        std::cerr << "Использование: " << argv[0] << " [файл программы]\n";
        return 1;
    }

    std::ifstream file;
    std::istream* input = &std::cin;
    if (argc == 2) {
        file.open(argv[1], std::ios::binary);
        if (!file) {
            std::cerr << "Не удалось открыть файл: " << argv[1] << '\n';
            return 1;
        }
        input = &file;
    }

    try {
        const std::string source{std::istreambuf_iterator<char>(*input),
                                 std::istreambuf_iterator<char>()};
        lexer::Lexer scanner(source);
        for (auto token = scanner.next(); token.type != lexer::TokenType::End;
             token = scanner.next()) {
            std::cout << token.line << ':' << token.column << '\t'
                      << lexer::tokenTypeName(token.type) << '\t' << token.lexeme << '\n';
        }
    } catch (const std::exception& error) {
        std::cerr << "Ошибка: " << error.what() << '\n';
        return 1;
    }
    return 0;
}
