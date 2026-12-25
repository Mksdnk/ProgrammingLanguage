cmake_minimum_required(VERSION 3.16)
project(ProgrammingLanguage LANGUAGES CXX)

add_library(lexer_lib STATIC
    src/lexer/lexer.cpp
    src/lexer/token.cpp
    src/lexer/trie.cpp
)
target_include_directories(lexer_lib PUBLIC src)
target_compile_features(lexer_lib PUBLIC cxx_std_17)

add_executable(lexer main.cpp)
target_link_libraries(lexer PRIVATE lexer_lib)

add_executable(parser
    parser_main.cpp
    src/parser/parser.cpp
)
target_link_libraries(parser PRIVATE lexer_lib)
